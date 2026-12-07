"use client";

import { useEffect } from "react";
import { AuraEngine } from "../AuraEngine";
import { AURA_SIZES, getAuraLayerProfile } from "../auraProfiles";

const TEXTURE_SIZE = 64;
const FLAME_TEXTURE_HEIGHT = 96;
const TAU = Math.PI * 2;
const SIZE_LIMITS = { sm: 40, md: 80, lg: 140 }; // Increased particle limits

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

    const gradient = context.createRadialGradient(32, 32, 1, 32, 32, 31);
    if (smoke) {
        gradient.addColorStop(0, colors.smoke);
        gradient.addColorStop(0.35, colors.smoke);
        gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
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

function createFlameStamp(colors) {
    const canvas = document.createElement("canvas");
    canvas.width = TEXTURE_SIZE;
    canvas.height = FLAME_TEXTURE_HEIGHT;
    const context = canvas.getContext("2d");
    if (!context) return canvas;

    const gradient = context.createLinearGradient(0, 0, 0, FLAME_TEXTURE_HEIGHT);
    gradient.addColorStop(0, colors.core);
    gradient.addColorStop(0.18, colors.mid);
    gradient.addColorStop(0.56, colors.edge);
    gradient.addColorStop(0.82, colors.mid);
    gradient.addColorStop(1, colors.core);
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(32, 96);
    context.bezierCurveTo(8, 83, 11, 59, 25, 43);
    context.bezierCurveTo(19, 30, 23, 15, 35, 2);
    context.bezierCurveTo(34, 24, 52, 30, 49, 50);
    context.bezierCurveTo(63, 67, 51, 86, 32, 96);
    context.closePath();
    context.fill();

    const coreGradient = context.createLinearGradient(0, 22, 0, 96);
    coreGradient.addColorStop(0, colors.core);
    coreGradient.addColorStop(1, colors.mid);
    context.globalAlpha = 0.62;
    context.fillStyle = coreGradient;
    context.beginPath();
    context.moveTo(32, 91);
    context.bezierCurveTo(23, 76, 26, 62, 33, 48);
    context.bezierCurveTo(38, 63, 45, 70, 38, 84);
    context.closePath();
    context.fill();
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

    const radius = Math.min(width, height) * 0.4;
    const angle = Math.random() * TAU;
    particle.baseX = width / 2 + Math.cos(angle) * radius;
    particle.baseY = height / 2 + Math.sin(angle) * radius;
    particle.sideDrift = (Math.random() - 0.5) * radius * profile.spread;
    // Increased Rise Speed & Aggressiveness
    particle.rise = (1.2 + Math.random() * 2.0) * profile.riseSpeed * 1.8;
    particle.radius = radius * (particle.smoke ? 0.18 : 0.12) * (0.7 + Math.random() * 0.9);
}

function createState(profile, size) {
    const sizeConfig = AURA_SIZES[size] || AURA_SIZES.md;
    const count = Math.min(SIZE_LIMITS[size] || SIZE_LIMITS.md, profile.particleCount * 1.5, sizeConfig.maxParticles * 1.5);
    const smokeCount = Math.round(count * profile.smokeRatio);
    const particles = Array.from({ length: Math.floor(count) }, (_, index) => ({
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
        flameStamp: createFlameStamp(profile.colors),
        cardStamp: createRadialStamp(profile.colors),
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
        
        // Heavier, brighter fade
        const fade = Math.sin(progress * Math.PI) * (particle.smoke ? 0.4 : 1.0);
        const flicker = smoothNoise(time * (0.0014 + profile.flicker * 0.002), particle.phase);
        const x = particle.baseX + particle.sideDrift * progress
            + (variant === "card" ? particle.directionX * particle.rise * progress : 0)
            + flicker * radius * profile.flicker * 0.2;
        const y = particle.baseY + (variant === "card"
            ? particle.directionY * particle.rise * progress
            : -radius * particle.rise * progress);
        const particleRadius = Math.max(2, particle.radius * (1 - progress * 0.62));

        context.globalAlpha = fade * quality;
        if (particle.smoke && state.smokeStamp) {
            context.globalCompositeOperation = "source-over";
            context.drawImage(state.smokeStamp, x - particleRadius, y - particleRadius, particleRadius * 2, particleRadius * 2);
            context.globalCompositeOperation = "lighter";
        } else if (variant === "card") {
            context.drawImage(state.cardStamp, x - particleRadius, y - particleRadius, particleRadius * 2, particleRadius * 2);
        } else {
            // Massive flames
            const flameWidth = particleRadius * 2.8;
            const flameHeight = particleRadius * 6.0;
            const lean = Math.sin(particle.phase + time * 0.003) * 0.25 + flicker * 0.15;
            context.save();
            context.translate(x, y);
            context.rotate(lean);
            context.drawImage(state.flameStamp, -flameWidth / 2, -flameHeight, flameWidth, flameHeight);
            context.restore();
        }
    }
    context.restore();
}

export default function FlameLayer({ canvasRef, rootRef, groupId, profile, size, variant }) {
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
            state: createState(layerProfile, size),
            draw: drawFlames,
            layerId: "flames"
        });
    }, [groupId, profile, rootRef, size, variant]);

    return null;
}