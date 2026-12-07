"use client";

import { useEffect } from "react";
import { AuraEngine } from "../AuraEngine";
import { getAuraLayerProfile } from "../auraProfiles";

const randomBetween = (min, max) => min + Math.random() * (max - min);

function makeLine(start, end, width, roughness) {
    const segments = 5 + Math.floor(Math.random() * 2);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const normalX = -dy / length;
    const normalY = dx / length;
    const points = [start];

    for (let index = 1; index < segments; index += 1) {
        const progress = index / segments;
        const displacement = randomBetween(-1, 1) * width * roughness * (1 - Math.abs(0.5 - progress));
        points.push({
            x: start.x + dx * progress + normalX * displacement,
            y: start.y + dy * progress + normalY * displacement
        });
    }

    points.push(end);
    return points;
}

function endpoints(profile, width, height, variant) {
    if (variant === "card") {
        const pointOnEdge = () => {
            const edge = Math.floor(Math.random() * 4);
            return edge === 0 ? { x: Math.random() * width, y: 0 }
                : edge === 1 ? { x: width, y: Math.random() * height }
                    : edge === 2 ? { x: Math.random() * width, y: height }
                        : { x: 0, y: Math.random() * height };
        };
        return [pointOnEdge(), pointOnEdge()];
    }

    const cx = width / 2;
    const cy = height / 2;
    if (profile.boltStyle === "converge") {
        const side = Math.random() < 0.5 ? -1 : 1;
        return [
            { x: cx + side * width * 0.46, y: cy - height * 0.18 },
            { x: cx + randomBetween(-width * 0.1, width * 0.1), y: cy - height * 0.03 }
        ];
    }
    if (profile.boltStyle === "slash") {
        const side = Math.random() < 0.5 ? -1 : 1;
        return [
            { x: cx + side * width * 0.55, y: cy + randomBetween(-height * 0.3, height * 0.1) },
            { x: cx - side * width * 0.45, y: cy - randomBetween(height * 0.15, height * 0.5) }
        ];
    }
    if (profile.boltStyle === "rising") {
        const x = cx + randomBetween(-width * 0.3, width * 0.3);
        return [{ x, y: height * 0.86 }, { x: x + randomBetween(-width * 0.14, width * 0.14), y: height * 0.08 }];
    }
    if (profile.boltStyle === "heavy") {
        const x = cx + randomBetween(-width * 0.35, width * 0.35);
        return [{ x, y: height * 0.88 }, { x: x + randomBetween(-width * 0.2, width * 0.2), y: height * 0.23 }];
    }
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.min(width, height) * 0.4;
    return [
        { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius },
        { x: cx + Math.cos(angle + 1.5) * radius, y: cy + Math.sin(angle + 1.5) * radius }
    ];
}

function createBolt(profile, width, height, variant, now) {
    const [start, end] = endpoints(profile, width, height, variant);
    const styleFactor = profile.boltStyle === "slash" ? 0.85 : profile.boltStyle === "heavy" ? 1.8 : 1;
    const lineWidth = Math.max(1, Math.min(width, height) * 0.018 * styleFactor);
    const branches = [];
    const branchCount = 1 + Math.floor(Math.random() * 2);
    const mainLine = makeLine(start, end, lineWidth, profile.boltStyle === "slash" ? 1.5 : 1);

    for (let index = 0; index < branchCount; index += 1) {
        const origin = mainLine[1 + Math.floor(Math.random() * (mainLine.length - 2))];
        const direction = Math.random() < 0.5 ? -1 : 1;
        const branchEnd = {
            x: origin.x + direction * randomBetween(width * 0.06, width * 0.17),
            y: origin.y + randomBetween(-height * 0.16, height * 0.16)
        };
        branches.push(makeLine(origin, branchEnd, lineWidth * 0.58, 1.1));
    }

    return {
        alive: true,
        startAt: now,
        life: randomBetween(110, 260),
        flickerFrames: 2 + Math.floor(Math.random() * 2),
        width: lineWidth,
        mainLine,
        branches
    };
}

function drawPath(context, points) {
    context.beginPath();
    context.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
        context.lineTo(points[index].x, points[index].y);
    }
    context.stroke();
}

function createState() {
    return { bolts: [null, null], nextSpawnAt: 0, root: null, pulseActive: false, pulseUntil: 0 };
}

function drawBolts(context, frame) {
    const { state, profile, width, height, time, quality, root } = frame;
    state.root = root;
    if (quality < 0.7) {
        if (state.pulseActive) {
            state.pulseActive = false;
            root.dataset.auraBoltPulse = "false";
        }
        return;
    }

    if (time >= state.nextSpawnAt && state.bolts.some((bolt) => !bolt || !bolt.alive)) {
        const index = state.bolts.findIndex((bolt) => !bolt || !bolt.alive);
        state.bolts[index] = createBolt(profile, width, height, frame.variant, time);
        state.pulseUntil = Math.max(state.pulseUntil, time + state.bolts[index].life + 120);
        state.nextSpawnAt = time + randomBetween(profile.boltInterval[0], profile.boltInterval[1]);
    }

    let active = false;
    for (const bolt of state.bolts) {
        if (!bolt || !bolt.alive) continue;
        const elapsed = time - bolt.startAt;
        if (elapsed >= bolt.life) {
            bolt.alive = false;
            continue;
        }
        active = true;
        const flickerStep = Math.max(1, bolt.life / (bolt.flickerFrames * 2));
        const flickerOn = Math.floor(elapsed / flickerStep) % 2 === 0;
        const envelope = Math.sin((elapsed / bolt.life) * Math.PI);
        const alpha = (flickerOn ? 0.7 : 0.24) * envelope * quality;
        context.save();
        context.globalCompositeOperation = "lighter";
        context.lineCap = "round";
        context.lineJoin = "round";

        context.globalAlpha = alpha * 0.12;
        context.strokeStyle = profile.colors.edge;
        context.lineWidth = bolt.width * 6;
        drawPath(context, bolt.mainLine);
        for (const path of bolt.branches) drawPath(context, path);

        context.globalAlpha = alpha * 0.35;
        context.strokeStyle = profile.colors.mid;
        context.lineWidth = bolt.width * 2.2;
        drawPath(context, bolt.mainLine);
        for (const path of bolt.branches) drawPath(context, path);

        context.globalAlpha = alpha;
        context.strokeStyle = profile.colors.core;
        context.lineWidth = Math.max(1, bolt.width * 0.5);
        drawPath(context, bolt.mainLine);
        for (const path of bolt.branches) drawPath(context, path);
        context.restore();
    }

    const pulseActive = active || time < state.pulseUntil;
    if (state.pulseActive !== pulseActive) {
        state.pulseActive = pulseActive;
        root.dataset.auraBoltPulse = String(pulseActive);
    }
}

export default function BoltLayer({ canvasRef, rootRef, groupId, profile, size, variant }) {
    useEffect(() => {
        if (!canvasRef.current || !rootRef.current) return undefined;
        const layerProfile = getAuraLayerProfile(profile, rootRef.current);
        return AuraEngine.register({
            canvas: canvasRef.current,
            root: rootRef.current,
            groupId,
            size,
            variant,
            profile: layerProfile,
            state: createState(),
            draw: drawBolts,
            layerId: "bolts"
        });
    }, [canvasRef, groupId, profile, rootRef, size, variant]);

    return null;
}
