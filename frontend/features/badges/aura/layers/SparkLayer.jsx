"use client";

import { useEffect, useRef } from "react";
import { AuraEngine } from "../AuraEngine";
import { AURA_SIZES } from "../auraProfiles";

const SIZE_LIMITS = { sm: 12, md: 22, lg: 38 };

function makeSparkStamp(color) {
    const canvas = document.createElement("canvas");
    canvas.width = 24;
    canvas.height = 24;
    const context = canvas.getContext("2d");
    if (!context) return canvas;
    const gradient = context.createRadialGradient(12, 12, 0, 12, 12, 11);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.23, color);
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 24, 24);
    return canvas;
}

function createSparkState(profile, size) {
    const sizeConfig = AURA_SIZES[size] || AURA_SIZES.md;
    const count = Math.min(SIZE_LIMITS[size] || SIZE_LIMITS.md, profile.sparkCount);
    return {
        particles: Array.from({ length: count }, () => ({
            x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 0, radius: 0, phase: 0
        })),
        stamp: makeSparkStamp(profile.colors.core),
        detailScale: sizeConfig.particleScale
    };
}

function spawnSpark(particle, width, height, profile, variant) {
    const centerX = width / 2;
    const centerY = height / 2;
    const edge = Math.floor(Math.random() * 4);

    if (variant === "card") {
        const padX = width * (0.12 / 1.24);
        const padY = height * (0.12 / 1.24);
        const horizontal = edge === 0 || edge === 2;
        particle.x = edge === 1 ? width - padX : edge === 3 ? padX : padX + Math.random() * (width - padX * 2);
        particle.y = edge === 0 ? padY : edge === 2 ? height - padY : padY + Math.random() * (height - padY * 2);
        particle.vx = edge === 1 ? 24 + Math.random() * 24 : edge === 3 ? -24 - Math.random() * 24 : (Math.random() - 0.5) * 20;
        particle.vy = edge === 0 ? -24 - Math.random() * 24 : edge === 2 ? 24 + Math.random() * 24 : -10 - Math.random() * 20;
        if (horizontal) particle.vx = (Math.random() - 0.5) * 28;
        particle.age = 0;
        particle.life = 0.65 + Math.random() * 1.2;
        particle.radius = 1.4 + Math.random() * 2.5;
        particle.phase = Math.random() * Math.PI * 2;
        return;
    }

    particle.x = edge === 0 ? 0 : edge === 1 ? width : Math.random() * width;
    particle.y = edge === 2 ? 0 : edge === 3 ? height : Math.random() * height;
    const dx = centerX - particle.x;
    const dy = centerY - particle.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const speed = 16 + Math.random() * 32;

    if (profile.sparkDirection === "inward") {
        particle.vx = (dx / distance) * speed;
        particle.vy = (dy / distance) * speed;
    } else {
        particle.vx = (Math.random() - 0.5) * speed * 0.8;
        const upward = profile.sparkDirection !== "both" || Math.random() > 0.5;
        particle.vy = upward ? -(18 + Math.random() * 42) : 14 + Math.random() * 28;
    }

    particle.age = 0;
    particle.life = 0.65 + Math.random() * (profile.tier === 1 ? 2 : 1.2);
    particle.radius = (profile.tier === 1 ? 2.8 : 1.4) + Math.random() * (profile.tier === 1 ? 2.5 : 1.5);
    particle.phase = Math.random() * Math.PI * 2;
}

function drawSparks(context, frame) {
    const { state, profile, width, height, time, delta, quality, variant } = frame;
    const activeCount = Math.max(1, Math.floor(state.particles.length * quality * state.detailScale));
    context.save();
    context.globalCompositeOperation = "lighter";
    for (let index = 0; index < activeCount; index += 1) {
        const particle = state.particles[index];
        if (particle.life === 0 || particle.age >= particle.life) spawnSpark(particle, width, height, profile, variant);
        particle.age += delta / 1000;
        const progress = particle.age / particle.life;
        particle.x += particle.vx * delta / 1000;
        particle.y += particle.vy * delta / 1000;
        const opacity = Math.sin(Math.min(1, progress) * Math.PI) * (0.42 + Math.sin(time * 0.008 + particle.phase) * 0.2);
        const radius = particle.radius * (1 - progress * 0.45);
        context.globalAlpha = opacity * quality;
        context.drawImage(state.stamp, particle.x - radius, particle.y - radius, radius * 2, radius * 2);
        if (profile.tier >= 3) {
            context.strokeStyle = profile.colors.mid;
            context.lineWidth = Math.max(0.5, radius * 0.35);
            context.beginPath();
            context.moveTo(particle.x, particle.y);
            context.lineTo(particle.x - particle.vx * 0.06, particle.y - particle.vy * 0.06);
            context.stroke();
        }
    }
    context.restore();
}

export default function SparkLayer({ rootRef, groupId, profile, size, variant }) {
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
            state: createSparkState(profile, size),
            draw: drawSparks
        });
    }, [groupId, profile, rootRef, size, variant]);

    return <canvas ref={canvasRef} className="badge-aura__canvas badge-aura__sparks" aria-hidden="true"/>;
}
