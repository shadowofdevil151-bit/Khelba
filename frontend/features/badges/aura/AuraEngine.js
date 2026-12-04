const MAX_FULL_QUALITY_GROUPS = 6;
const MAX_DPR = 2;
const QUALITY_BY_DEVICE = { high: 1, medium: 0.72, low: 0.46 };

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

        if (typeof window !== "undefined") {
            this.motionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
            this.reducedMotion = this.motionQuery?.matches || false;
            this.onMotionPreferenceChange = (event) => {
                this.reducedMotion = event.matches;
                if (this.reducedMotion && this.frameId !== null) {
                    cancelAnimationFrame(this.frameId);
                    this.frameId = null;
                    this.entries.forEach((entry) => entry.context?.clearRect(0, 0, entry.width, entry.height));
                } else {
                    this.schedule();
                }
            };
            if (this.motionQuery?.addEventListener) this.motionQuery.addEventListener("change", this.onMotionPreferenceChange);
            else this.motionQuery?.addListener?.(this.onMotionPreferenceChange);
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

    register({ canvas, root, groupId, size, variant, profile, draw, state }) {
        if (!canvas || !root || !groupId || typeof draw !== "function") return () => {};

        let group = this.groups.get(groupId);
        if (!group) {
            group = { id: groupId, root, visible: true, quality: 0, order: this.nextOrder++, entries: new Set() };
            this.groups.set(groupId, group);
            root.dataset.auraVisible = "true";
            this.intersectionObserver?.observe(root);
        }

        const entry = {
            canvas,
            group,
            size,
            variant,
            profile,
            draw,
            state,
            context: canvas.getContext("2d", { alpha: true, desynchronized: true }),
            width: 0,
            height: 0,
            pixelRatio: 0,
            quality: 0,
            frame: { time: 0, delta: 0, width: 0, height: 0, quality: 0, profile, size, variant, state }
        };
        group.entries.add(entry);
        this.entries.set(entry, entry);
        this.canvasEntries.set(canvas, entry);
        this.resizeObserver?.observe(canvas);
        this.resizeCanvas(entry);
        this.updateQuality();
        this.schedule();

        return () => this.unregister(entry);
    }

    unregister(entry) {
        if (!this.entries.has(entry)) return;
        this.entries.delete(entry);
        this.canvasEntries.delete(entry.canvas);
        this.resizeObserver?.unobserve(entry.canvas);
        entry.group.entries.delete(entry);
        if (entry.group.entries.size === 0) {
            this.intersectionObserver?.unobserve(entry.group.root);
            entry.group.root.dataset.auraVisible = "false";
            this.groups.delete(entry.group.id);
        }
        this.updateQuality();
        if (!this.hasRunnableEntries() && this.frameId !== null) {
            cancelAnimationFrame(this.frameId);
            this.frameId = null;
        }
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
        const deviceQuality = QUALITY_BY_DEVICE[this.deviceTier] * this.performanceScale;

        visibleGroups.forEach((group, index) => {
            group.quality = index < MAX_FULL_QUALITY_GROUPS ? deviceQuality : 0;
            group.root.dataset.auraQuality = String(group.quality > 0 ? group.quality : 0);
            group.entries.forEach((entry) => {
                entry.quality = group.quality;
                this.resizeCanvas(entry);
            });
        });
        this.groups.forEach((group) => {
            if (!group.visible) {
                group.quality = 0;
                group.root.dataset.auraQuality = "0";
                group.entries.forEach((entry) => { entry.quality = 0; });
            }
        });
    }

    hasRunnableEntries() {
        for (const entry of this.entries.keys()) {
            if (entry.group.visible && entry.quality > 0 && entry.context) return true;
        }
        return false;
    }

    schedule() {
        if (this.reducedMotion || this.frameId !== null || !this.hasRunnableEntries()) return;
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

        this.entries.forEach((entry) => {
            if (!entry.group.visible || entry.quality <= 0 || !entry.context) return;
            entry.context.clearRect(0, 0, entry.width, entry.height);
            entry.frame.time = time;
            entry.frame.delta = delta;
            entry.frame.width = entry.width;
            entry.frame.height = entry.height;
            entry.frame.quality = entry.quality;
            entry.draw(entry.context, entry.frame);
        });

        this.schedule();
    }
}

export const AuraEngine = new SharedAuraEngine();
