const MAX_FULL_QUALITY_GROUPS = 3;
const MAX_LITE_QUALITY_GROUPS = 8;
const MAX_DPR = 2;
const QUALITY_BY_DEVICE = { high: 1, medium: 0.72, low: 0.46 };
const LITE_QUALITY = 0.34;

class SharedAuraEngine {
    constructor() {
        this.entries = new Map();
        this.groups = new Map();
        this.canvasEntries = new WeakMap();
        this.nextOrder = 0;
        this.frameId = null;
        this.lastFrameTime = 0;
        this.slowFrames = 0;
        this.fastFrames = 0;
        this.performanceScale = 1;
        this.deviceTier = this.detectDeviceTier();
        this.reducedMotion = false;
        this.reducedMotionOverride = null;
        this.qualityOverride = null;

        if (typeof window !== "undefined") {
            this.motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
            this.reducedMotion = this.motionQuery?.matches || false;
            this.onMotionPreferenceChange = (event) => {
                this.reducedMotion = event.matches;
                if (this.isReducedMotion() && this.frameId !== null) {
                    cancelAnimationFrame(this.frameId);
                    this.frameId = null;
                    this.entries.forEach((entry) => entry.context?.clearRect(0, 0, entry.width, entry.height));
                } else {
                    this.schedule();
                }
            };
            if (this.motionQuery?.addEventListener) this.motionQuery.addEventListener("change", this.onMotionPreferenceChange);
            else this.motionQuery?.addListener?.(this.onMotionPreferenceChange);
            this.onVisibilityChange = () => {
                if (document.hidden && this.frameId !== null) {
                    cancelAnimationFrame(this.frameId);
                    this.frameId = null;
                } else {
                    this.schedule();
                }
            };
            document.addEventListener("visibilitychange", this.onVisibilityChange);
        }

        this.intersectionObserver = typeof IntersectionObserver === "undefined"
            ? null
            : new IntersectionObserver((records) => this.onIntersection(records), { threshold: 0.01 });
        this.resizeObserver = typeof ResizeObserver === "undefined"
            ? null
            : new ResizeObserver((records) => {
                records.forEach(({ target }) => {
                    const entry = this.canvasEntries.get(target);
                    if (entry) this.resizeCanvas(entry);
                });
            });
    }

    detectDeviceTier() {
        if (typeof navigator === "undefined") return "medium";
        const cores = Number(navigator.hardwareConcurrency) || 4;
        const memory = Number(navigator.deviceMemory) || 4;
        const saveData = navigator.connection?.saveData === true;
        if (saveData || cores <= 4 || memory <= 4) return "low";
        if (cores <= 8 || memory <= 8) return "medium";
        return "high";
    }

    isReducedMotion() {
        return this.reducedMotionOverride ?? this.reducedMotion;
    }

    ensureGroup({ root, groupId, variant }) {
        let group = this.groups.get(groupId);
        if (!group) {
            group = {
                id: groupId,
                root,
                variant,
                visible: true,
                quality: 0,
                order: this.nextOrder++,
                entries: new Set(),
                rootRegistered: false
            };
            this.groups.set(groupId, group);
            root.dataset.auraVisible = "true";
            this.intersectionObserver?.observe(root);
        }
        return group;
    }

    registerRoot({ root, groupId, variant }) {
        if (!root || !groupId) return () => {};
        const group = this.ensureGroup({ root, groupId, variant });
        group.rootRegistered = true;
        this.updateQuality();

        return () => {
            if (!this.groups.has(groupId)) return;
            group.rootRegistered = false;
            group.entries.forEach((entry) => this.removeEntry(entry));
            this.removeGroupIfUnused(group);
            this.updateQuality();
        };
    }

    register({ canvas, root, groupId, size, variant, profile, draw, state }) {
        if (!canvas || !root || !groupId || typeof draw !== "function") return () => {};

        const group = this.ensureGroup({ root, groupId, variant });
        let entry = this.canvasEntries.get(canvas);
        const pass = { draw, state, profile };

        if (entry && entry.group === group) {
            entry.passes.add(pass);
        } else {
            entry = {
                canvas,
                group,
                size,
                variant,
                context: canvas.getContext("2d", { alpha: true, desynchronized: true }),
                width: 0,
                height: 0,
                pixelRatio: 0,
                quality: 0,
                passes: new Set([pass]),
                frame: { time: 0, delta: 0, width: 0, height: 0, quality: 0, profile, size, variant, state }
            };
            group.entries.add(entry);
            this.entries.set(entry, entry);
            this.canvasEntries.set(canvas, entry);
            this.resizeObserver?.observe(canvas);
            this.resizeCanvas(entry);
        }

        this.updateQuality();
        this.schedule();

        return () => {
            entry.passes.delete(pass);
            if (entry.passes.size === 0) this.removeEntry(entry);
            this.removeGroupIfUnused(group);
            this.updateQuality();
        };
    }

    removeEntry(entry) {
        if (!this.entries.has(entry)) return;
        this.entries.delete(entry);
        this.canvasEntries.delete(entry.canvas);
        this.resizeObserver?.unobserve(entry.canvas);
        entry.group.entries.delete(entry);
        entry.context?.clearRect(0, 0, entry.width, entry.height);
    }

    removeGroupIfUnused(group) {
        if (group.rootRegistered || group.entries.size > 0) return;
        this.intersectionObserver?.unobserve(group.root);
        group.root.dataset.auraVisible = "false";
        group.root.dataset.auraQuality = "static";
        this.groups.delete(group.id);
    }

    setReducedMotionOverride(value) {
        this.reducedMotionOverride = typeof value === "boolean" ? value : null;
        if (this.isReducedMotion()) {
            if (this.frameId !== null) cancelAnimationFrame(this.frameId);
            this.frameId = null;
            this.entries.forEach((entry) => entry.context?.clearRect(0, 0, entry.width, entry.height));
        } else {
            this.schedule();
        }
    }

    setQualityOverride(tier) {
        this.qualityOverride = ["high", "medium", "low"].includes(tier) ? tier : null;
        this.updateQuality();
        this.schedule();
    }

    onIntersection(records) {
        records.forEach(({ target, isIntersecting }) => {
            const group = this.groups.get(target.dataset.auraGroup);
            if (!group || group.visible === isIntersecting) return;
            group.visible = isIntersecting;
            group.root.dataset.auraVisible = String(isIntersecting);
            if (!isIntersecting) {
                group.entries.forEach((entry) => {
                    entry.context?.clearRect(0, 0, entry.width, entry.height);
                });
            }
        });
        this.updateQuality();
        this.schedule();
    }

    resizeCanvas(entry) {
        const rect = entry.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const ratio = Math.min(window.devicePixelRatio || 1, MAX_DPR, entry.quality > 0.75 ? MAX_DPR : 1.25);
        if (rect.width === entry.width && rect.height === entry.height && ratio === entry.pixelRatio) return;
        entry.width = rect.width;
        entry.height = rect.height;
        entry.pixelRatio = ratio;
        entry.canvas.width = Math.max(1, Math.round(rect.width * ratio));
        entry.canvas.height = Math.max(1, Math.round(rect.height * ratio));
        entry.context?.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    updateQuality() {
        const visibleGroups = [...this.groups.values()]
            .filter((group) => group.visible)
            .sort((left, right) => left.order - right.order);
        const deviceTier = this.qualityOverride || this.deviceTier;
        const deviceQuality = QUALITY_BY_DEVICE[deviceTier] * this.performanceScale;
        let fullCount = 0;
        let activeCount = 0;

        visibleGroups.forEach((group) => {
            if (deviceTier === "low") {
                group.quality = activeCount < MAX_LITE_QUALITY_GROUPS ? LITE_QUALITY : 0;
            } else if (group.variant !== "row" && fullCount < MAX_FULL_QUALITY_GROUPS) {
                group.quality = deviceQuality;
                fullCount += 1;
            } else if (activeCount < MAX_LITE_QUALITY_GROUPS) {
                group.quality = LITE_QUALITY;
            } else {
                group.quality = 0;
            }
            if (group.quality > 0) activeCount += 1;
            group.root.dataset.auraQuality = group.quality >= 0.7 ? "full" : group.quality > 0 ? "lite" : "static";
            group.entries.forEach((entry) => {
                entry.quality = group.quality;
                this.resizeCanvas(entry);
            });
        });
        const visibleRows = visibleGroups.filter((group) => group.variant === "row");
        visibleRows.forEach((group, index) => {
            group.root.dataset.auraRowAnimated = String(index < 6 && group.quality > 0);
        });
        this.groups.forEach((group) => {
            if (!group.visible) {
                group.quality = 0;
                group.root.dataset.auraQuality = "static";
                group.root.dataset.auraRowAnimated = "false";
                group.entries.forEach((entry) => { entry.quality = 0; });
            }
        });
    }

    hasRunnableEntries() {
        for (const entry of this.entries.keys()) {
            if (entry.group.visible && entry.quality >= LITE_QUALITY && entry.context) return true;
        }
        return false;
    }

    schedule() {
        if (typeof document === "undefined" || this.isReducedMotion() || document.hidden || this.frameId !== null || !this.hasRunnableEntries()) return;
        this.frameId = requestAnimationFrame((time) => this.tick(time));
    }

    monitorFrame(delta) {
        if (delta > 34) {
            this.slowFrames += 1;
            this.fastFrames = 0;
        } else if (delta < 22) {
            this.fastFrames += 1;
            this.slowFrames = 0;
        }

        if (this.slowFrames >= 24) {
            this.performanceScale = Math.max(0.38, this.performanceScale * 0.8);
            this.slowFrames = 0;
            this.updateQuality();
        } else if (this.fastFrames >= 360 && this.performanceScale < 1) {
            this.performanceScale = Math.min(1, this.performanceScale + 0.08);
            this.fastFrames = 0;
            this.updateQuality();
        }
    }

    tick(time) {
        this.frameId = null;
        const delta = this.lastFrameTime ? Math.min(50, time - this.lastFrameTime) : 16.7;
        this.lastFrameTime = time;
        this.monitorFrame(delta);

        for (const entry of this.entries.keys()) {
            if (!entry.group.visible || entry.quality < LITE_QUALITY || !entry.context) continue;
            entry.context.clearRect(0, 0, entry.width, entry.height);
            entry.frame.time = time;
            entry.frame.delta = delta;
            entry.frame.width = entry.width;
            entry.frame.height = entry.height;
            entry.frame.quality = entry.quality;
            for (const pass of entry.passes) {
                entry.frame.profile = pass.profile;
                entry.frame.state = pass.state;
                entry.frame.root = entry.group.root;
                pass.draw(entry.context, entry.frame);
            }
        }

        this.schedule();
    }
}

export const AuraEngine = new SharedAuraEngine();
