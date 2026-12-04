"use client";

import { useEffect, useRef } from "react";
import { AuraEngine } from "../AuraEngine";
import { AURA_SIZES } from "../auraProfiles";

const TEXTURE_SIZE = 72;
const TAU = Math.PI * 2;
const SIZE_LIMITS = { sm: 26, md: 56, lg: 92 };

function hashNoise(value, seed) {
    const sample = Math.sin(value * 127.1 + seed * 311.7) * 43758.5453;
    return (sample - Math.floor(sample)) * 2 - 1;
}

function smoothNoise(time, seed) {
    const whole = Math.floor(time);
    const fraction = time - whole;
    const smooth = fraction * fraction * (3 - 2 * fraction);
    const left = hashNoise(whole, seed);
    return left + (hashNoise(whole + 1, seed) - left) * smooth;
}

function createRadialStamp(colors, smoke = false) {
    const canvas = document.createElement("canvas");
    canvas.width = TEXTURE_SIZE;
    canvas.height = TEXTURE_SIZE;
    const context = canvas.getContext("2d");
    if (!context) return canvas;

    const gradient = context.createRadialGradient(36, 36, 1, 36, 36, 35);
    if (smoke) {
        gradient.addColorStop(0, "rgba(10, 8, 12, .55)");
        gradient.addColorStop(0.35, colors.smoke);
        gradient.addColorStop(1, "rgba(10, 8, 12, 0)");
    } else {
        gradient.addColorStop(0, colors.core);
        gradient.addColorStop(0.3, colors.mid);
        gradient.addColorStop(0.72, colors.edge);
        gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    }
    context.fillStyle = gradient;
    context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    return canvas;
}

function spawn(particle, width, height, profile, variant) {
    const firstSpawn = !particle.hasSpawned;
    particle.hasSpawned = true;
    particle.life = 0.8 + Math.random() * 1.35;
    particle.age = firstSpawn ? Math.random() * particle.life : 0;
    particle.phase = Math.random() * TAU;

    if (variant === "card") {
        const padX = width * (0.12 / 1.24);
        const padY = height * (0.12 / 1.24);
        const edge = Math.floor(Math.random() * 4);
        const horizontal = edge === 0 || edge === 2;
        particle.baseX = edge === 1 ? width - padX : edge === 3 ? padX : padX + Math.random() * (width - padX * 2);
        particle.baseY = edge === 0 ? padY : edge === 2 ? height - padY : padY + Math.random() * (height - padY * 2);
        particle.directionX = edge === 1 ? 1 : edge === 3 ? -1 : 0;
        particle.directionY = edge === 0 ? -1 : edge === 2 ? 1 : -0.25;
        particle.sideDrift = (Math.random() - 0.5) * (horizontal ? width : height) * 0.12;
        particle.rise = Math.min(width, height) * (0.1 + Math.random() * 0.06);
        particle.radius = Math.max(5, Math.min(width, height) * 0.045 * (0.7 + Math.random() * 0.9));
        return;
    }

    const radius = Math.min(width, height) * 0.3;
    const angle = Math.random() * TAU;
    particle.baseX = width / 2 + Math.cos(angle) * radius;
    particle.baseY = height / 2 + Math.sin(angle) * radius;
    particle.sideDrift = (Math.random() - 0.5) * radius * profile.spread;
    particle.rise = (0.7 + Math.random() * 1.6) * profile.riseSpeed;
    particle.radius = radius * (particle.smoke ? 0.18 : 0.11) * (0.7 + Math.random() * 0.9);
}

function createState(profile, size) {
    const sizeConfig = AURA_SIZES[size] || AURA_SIZES.md;
    const count = Math.min(SIZE_LIMITS[size] || SIZE_LIMITS.md, profile.particleCount, sizeConfig.maxParticles);
    const smokeCount = Math.round(count * profile.smokeRatio);
    const particles = Array.from({ length: count }, (_, index) => ({
        age: 0,
        life: 0,
        baseX: 0,
        baseY: 0,
        phase: 0,
        sideDrift: 0,
        directionX: 0,
        directionY: 0,
        rise: 0,
        radius: 0,
        hasSpawned: false,
        smoke: index < smokeCount
    }));

    return {
        particles,
        flameStamp: createRadialStamp(profile.colors),
        smokeStamp: smokeCount ? createRadialStamp(profile.colors, true) : null
    };
}

function drawFlames(context, frame) {
    const { state, profile, width, height, time, delta, quality, size, variant } = frame;
    const radius = Math.min(width, height) * 0.3;
    const detailScale = (AURA_SIZES[size] || AURA_SIZES.md).particleScale;
    context.save();
    context.globalCompositeOperation = "lighter";

    const activeCount = Math.max(1, Math.floor(state.particles.length * quality * detailScale));
    for (let index = 0; index < activeCount; index += 1) {
        const particle = state.particles[index];
        if (particle.life === 0 || particle.age >= particle.life) spawn(particle, width, height, profile, variant);
        particle.age += delta / 1000;
        const progress = Math.min(1, particle.age / particle.life);
        const fade = Math.sin(progress * Math.PI) * (particle.smoke ? 0.3 : 0.76);
        const flicker = smoothNoise(time * (0.0014 + profile.flicker * 0.002), particle.phase);
        const x = particle.baseX + particle.sideDrift * progress
            + (variant === "card" ? particle.directionX * particle.rise * progress : 0)
            + flicker * radius * profile.flicker * 0.11;
        const y = particle.baseY + (variant === "card"
            ? particle.directionY * particle.rise * progress
            : -radius * particle.rise * progress);
        const particleRadius = Math.max(2, particle.radius * (1 - progress * 0.62));

        context.globalAlpha = fade * quality;
        if (particle.smoke && state.smokeStamp) {
            context.globalCompositeOperation = "source-over";
            context.drawImage(state.smokeStamp, x - particleRadius, y - particleRadius, particleRadius * 2, particleRadius * 2);
            context.globalCompositeOperation = "lighter";
        } else {
            context.drawImage(state.flameStamp, x - particleRadius, y - particleRadius, particleRadius * 2, particleRadius * 2);
        }
    }
    context.restore();
}

export default function FlameLayer({ rootRef, groupId, profile, size, variant }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (!canvasRef.current || !rootRef.current) return undefined;
        return AuraEngine.register({
            canvas: canvasRef.current,
            root: rootRef.current,
            groupId,
            size,
            variant,
            profile,
            state: createState(profile, size),
            draw: drawFlames
        });
    }, [groupId, profile, rootRef, size, variant]);

    return <canvas ref={canvasRef} className="badge-aura__canvas badge-aura__flames" aria-hidden="true"/>;
}
