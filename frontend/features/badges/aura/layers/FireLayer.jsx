"use client";

import { useEffect } from "react";
import { AuraEngine } from "../AuraEngine";
import { getAuraLayerProfile } from "../auraProfiles";

/* ------------------------------------------------------------------ */
/* Tunables                                                            */
/* ------------------------------------------------------------------ */

// Particle budget per aura size (flames + hot cores + embers combined).
const PARTICLES = { lg: 110, md: 60, sm: 26 };

// Sprite sizes in px. Each sprite is rendered ONCE and reused forever.
const FLAME_W = 112;
const FLAME_H = 192;
const CORE_W = 80;
const CORE_H = 128;
const SPARK_PX = 24;
const GLOW_PX = 128;

// Visible height of a tongue inside its sprite (see buildTongue).
const FLAME_VIS = FLAME_H * 0.84;
const CORE_VIS = CORE_H * 0.84;

// Flames spawn on both sides of the body, from low sides up to ~120 degrees.
const SPAWN_ARC = 2.1;
// Rim sprite peaks at 76% of its half-size, so scale it to hug the body.
const RIM_SCALE = 2 / 0.76;

const KIND_FLAME = 0;
const KIND_CORE = 1;
const KIND_SPARK = 2;

// Particle data lives in ONE Float32Array (no objects, no GC pressure).
const X = 0;
const Y = 1;
const VX = 2;
const VY = 3;
const AGE = 4;
const LIFE = 5;
const SCALE = 6;
const PHASE = 7;
const SWAY = 8;
const SWAY_F = 9;
const KIND = 10;
const VAR = 11;
const LIVE = 12;
const MIR = 13;
const STRIDE = 14;

// Goku-gold fallback. For a Madara / Susanoo look give the profile
// colors like { core: "#f1e0ff", mid: "#9b4dff", edge: "#3b1a9e" }.
const FALLBACK_COLORS = { core: "#fffbe6", mid: "#ffc21a", edge: "#ff6a00" };

const FLAME_SHAPES = [
    { halfW: 0.32, lean: -14, belly: 0.18 },
    { halfW: 0.27, lean: 11, belly: 0.06 },
    { halfW: 0.36, lean: -4, belly: 0.26 },
    { halfW: 0.29, lean: 18, belly: 0.12 },
];

const CORE_SHAPES = [
    { halfW: 0.31, lean: -8, belly: 0.2 },
    { halfW: 0.27, lean: 9, belly: 0.1 },
];

/* ------------------------------------------------------------------ */
/* Sprite factory (runs once per color set, shared by every instance)  */
/* ------------------------------------------------------------------ */

function makeCanvas(w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas;
}

// Flame tongue pointing up: S-curved sides, narrow licking tip.
function tonguePath(ctx, cx, baseY, h, halfW, lean, belly) {
    const tipY = baseY - h;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, baseY);
    ctx.bezierCurveTo(
        cx - halfW * (1 + belly), baseY - h * 0.38,
        cx - halfW * 0.25 + lean * 0.5, baseY - h * 0.72,
        cx + lean, tipY
    );
    ctx.bezierCurveTo(
        cx + halfW * 0.35 + lean * 0.45, baseY - h * 0.66,
        cx + halfW * (1 + belly), baseY - h * 0.34,
        cx + halfW, baseY
    );
    ctx.quadraticCurveTo(cx, baseY + halfW * 0.55, cx - halfW, baseY);
    ctx.closePath();
}

function buildTongue(w, h, shape, layers) {
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext("2d");
    const cx = w / 2;
    const baseY = h * 0.9;
    const fullH = h * 0.84;
    const meta = { img: canvas, ax: cx, ay: baseY };
    if (!ctx) return meta;

    const halfW = w * shape.halfW;

    // Nested layers (edge -> mid -> hot core) with a soft shadow glow each.
    // The blur is baked here, so runtime never touches shadowBlur or filter.
    for (let i = 0; i < layers.length; i++) {
        const layer = layers[i];
        ctx.globalAlpha = layer.alpha;
        ctx.fillStyle = layer.color;
        ctx.shadowColor = layer.color;
        ctx.shadowBlur = layer.blur;
        tonguePath(ctx, cx, baseY, fullH * layer.h, halfW * layer.w, shape.lean * layer.h, shape.belly);
        ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.shadowColor = "transparent";
    ctx.globalAlpha = 1;

    // Dissolve the tip so flames fade out instead of ending in a hard point.
    ctx.globalCompositeOperation = "destination-in";
    const mask = ctx.createLinearGradient(0, baseY - fullH, 0, baseY + halfW * 0.5);
    mask.addColorStop(0, "rgba(0,0,0,0)");
    mask.addColorStop(0.3, "rgba(0,0,0,0.75)");
    mask.addColorStop(0.7, "rgba(0,0,0,1)");
    mask.addColorStop(1, "rgba(0,0,0,0.7)");
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, w, h);

    return meta;
}

function maskRadial(ctx, size, stops) {
    const c = size / 2;
    const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
    for (let i = 0; i < stops.length; i++) {
        gradient.addColorStop(stops[i][0], `rgba(0,0,0,${stops[i][1]})`);
    }
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = "source-over";
}

// Paint opaque colors, then cut the alpha with a mask: keeps the hue
// correct all the way to the edge (no grey fringe from fading to black).
function buildRadial(size, colorStops, alphaStops) {
    const canvas = makeCanvas(size, size);
    const ctx = canvas.getContext("2d");
    if (ctx) {
        const c = size / 2;
        const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
        for (let i = 0; i < colorStops.length; i++) {
            gradient.addColorStop(colorStops[i][0], colorStops[i][1]);
        }
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);
        maskRadial(ctx, size, alphaStops);
    }
    return { img: canvas, ax: size / 2, ay: size / 2 };
}

const spriteCache = new Map();

function getSprites(colors) {
    const key = `${colors.core}|${colors.mid}|${colors.edge}`;
    let set = spriteCache.get(key);
    if (set) return set;

    const flameLayers = [
        { color: colors.edge, alpha: 0.75, w: 1, h: 1, blur: 14 },
        { color: colors.mid, alpha: 0.95, w: 0.72, h: 0.86, blur: 9 },
        { color: colors.core, alpha: 0.95, w: 0.3, h: 0.5, blur: 6 },
    ];
    const coreLayers = [
        { color: colors.mid, alpha: 0.85, w: 1, h: 1, blur: 9 },
        { color: colors.core, alpha: 1, w: 0.5, h: 0.65, blur: 6 },
    ];

    set = {
        flames: FLAME_SHAPES.map((s) => buildTongue(FLAME_W, FLAME_H, s, flameLayers)),
        cores: CORE_SHAPES.map((s) => buildTongue(CORE_W, CORE_H, s, coreLayers)),
        spark: buildRadial(
            SPARK_PX,
            [[0, colors.core], [0.35, colors.mid], [1, colors.edge]],
            [[0, 1], [0.25, 0.9], [0.6, 0.3], [1, 0]]
        ),
        // Wide soft halo around the body
        glow: buildRadial(
            GLOW_PX,
            [[0, colors.core], [0.3, colors.mid], [1, colors.edge]],
            [[0, 0.35], [0.4, 0.75], [0.7, 0.4], [1, 0]]
        ),
        // Thin bright energy outline hugging the body silhouette
        rim: buildRadial(
            GLOW_PX,
            [[0, colors.edge], [0.6, colors.edge], [0.78, colors.core], [0.9, colors.mid], [1, colors.edge]],
            [[0, 0], [0.5, 0], [0.74, 1], [0.88, 0.65], [1, 0]]
        ),
    };
    spriteCache.set(key, set);
    return set;
}

/* ------------------------------------------------------------------ */
/* Simulation                                                          */
/* ------------------------------------------------------------------ */

function createFireState(profile, size) {
    const count = Math.max(
        4,
        Math.round((PARTICLES[size] ?? PARTICLES.md) * (profile.density ?? 1))
    );
    const colors = { ...FALLBACK_COLORS, ...profile.colors };
    return {
        clock: 0,
        count,
        data: new Float32Array(count * STRIDE),
        sprites: getSprites(colors),
    };
}

function spawn(f, o, cx, cy, radius, rise, flameScale, sparksOk, first) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const theta = side * (0.1 + 0.9 * Math.random()) * SPAWN_ARC;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    // Flames low on the body are big, flames near the top stay short.
    const weight = 0.7 + 0.3 * (cosT + 1) * 0.5;

    const roll = Math.random();
    const kind = roll < 0.1 && sparksOk ? KIND_SPARK : roll < 0.34 ? KIND_CORE : KIND_FLAME;

    const ringR = radius * (0.8 + Math.random() * 0.2);
    f[o + X] = cx + sinT * ringR;
    f[o + Y] = cy + cosT * ringR * 1.05;
    f[o + PHASE] = Math.random() * 6.2832;
    f[o + SWAY_F] = 4 + Math.random() * 4;
    f[o + MIR] = Math.random() < 0.5 ? -1 : 1;
    f[o + KIND] = kind;
    f[o + LIVE] = 1;

    let life;
    if (kind === KIND_SPARK) {
        life = 0.6 + Math.random() * 0.9;
        f[o + VY] = -radius * (1.6 + Math.random() * 1.8) * rise;
        f[o + VX] = sinT * radius * 0.3 + (Math.random() - 0.5) * radius * 0.9;
        f[o + SWAY] = radius * (0.3 + Math.random() * 0.5);
        f[o + SCALE] = (radius * (0.08 + Math.random() * 0.12)) / SPARK_PX;
        f[o + VAR] = 0;
    } else if (kind === KIND_CORE) {
        life = 0.55 + Math.random() * 0.45;
        f[o + VY] = -radius * (0.7 + Math.random() * 0.6) * rise;
        f[o + VX] = sinT * radius * 0.15 + (Math.random() - 0.5) * radius * 0.15;
        f[o + SWAY] = radius * (0.2 + Math.random() * 0.3);
        f[o + SCALE] = (radius * (0.7 + Math.random() * 0.6) * weight * flameScale) / CORE_VIS;
        f[o + VAR] = Math.floor(Math.random() * CORE_SHAPES.length);
    } else {
        life = 0.95 + Math.random() * 0.75;
        f[o + VY] = -radius * (0.5 + Math.random() * 0.5) * rise;
        f[o + VX] = sinT * radius * (0.1 + Math.random() * 0.25) + (Math.random() - 0.5) * radius * 0.2;
        f[o + SWAY] = radius * (0.25 + Math.random() * 0.4);
        f[o + SCALE] = (radius * (1.2 + Math.random() * 0.9) * weight * flameScale) / FLAME_VIS;
        f[o + VAR] = Math.floor(Math.random() * FLAME_SHAPES.length);
    }

    f[o + LIFE] = life;
    f[o + AGE] = first ? Math.random() * life * 0.95 : 0;
}

function drawFire(context, frame) {
    const { state, profile, width, height, delta, quality } = frame;
    if (quality < 0.2) return;

    // Clamp so a background tab / long frame doesn't teleport the flames.
    const dt = Math.min(delta, 50) * 0.001;
    state.clock += dt;
    const t = state.clock;

    const q = Math.min(1, quality);
    const rise = profile.riseSpeed ?? 1;
    const intensity = profile.intensity ?? 1;
    const flameScale = profile.flameScale ?? 1;

    const cx = width * 0.5;
    const cy = height * 0.5;
    const radius = Math.min(width, height) * 0.25;

    const f = state.data;
    const sprites = state.sprites;
    const active = Math.max(1, Math.floor(state.count * q));
    const sparksOk = q >= 0.5;

    context.save();
    context.globalCompositeOperation = "lighter";

    // Compose per-particle transforms on top of whatever the engine set
    // (e.g. a devicePixelRatio scale) without allocating per particle.
    const B = context.getTransform();
    const ba = B.a;
    const bb = B.b;
    const bc = B.c;
    const bd = B.d;
    const be = B.e;
    const bf = B.f;

    /* 1) Halo + energy rim: only two draws, gives the "power" glow. */
    const breathe = 0.5 + 0.5 * Math.sin(t * 3.6);
    const flick = 0.92 + 0.08 * Math.sin(t * 27) * Math.sin(t * 11);

    const glowSize = radius * 4.8 * (1 + 0.05 * breathe);
    context.globalAlpha = Math.min(1, 0.9 * q * intensity * (0.8 + 0.2 * breathe) * flick);
    context.drawImage(sprites.glow.img, cx - glowSize / 2, cy - glowSize / 2, glowSize, glowSize);

    if (q >= 0.45) {
        const rimSize = radius * RIM_SCALE * (1 + 0.03 * breathe);
        context.globalAlpha = Math.min(1, 0.8 * q * intensity * flick);
        context.drawImage(sprites.rim.img, cx - rimSize / 2, cy - rimSize / 2, rimSize, rimSize);
    }

    /* 2) Flame tongues, hot cores and embers. */
    for (let i = 0; i < active; i++) {
        const o = i * STRIDE;

        if (f[o + LIVE] === 0 || f[o + AGE] >= f[o + LIFE]) {
            spawn(f, o, cx, cy, radius, rise, flameScale, sparksOk, f[o + LIVE] === 0);
        }

        const life = f[o + LIFE];
        const age = f[o + AGE] + dt;
        f[o + AGE] = age;
        if (age >= life) continue;

        const p = age / life;
        const phase = f[o + PHASE];
        const kind = f[o + KIND];

        // Lateral wobble + slight buoyancy acceleration
        const sway = Math.sin(age * f[o + SWAY_F] + phase) * f[o + SWAY];
        const vx = f[o + VX] + sway;
        const x = (f[o + X] += vx * dt);
        const y = (f[o + Y] += f[o + VY] * dt);
        f[o + VY] *= 1 + 0.35 * dt;

        const fadeIn = p < 0.1 ? p * 10 : 1;
        const fade = 1 - p * p * p;
        const s = f[o + SCALE];
        const e = ba * x + bc * y + be;
        const g = bb * x + bd * y + bf;

        if (kind === KIND_SPARK) {
            const twinkle = 0.65 + 0.35 * Math.sin(age * 40 + phase);
            const sp = s * (1 - 0.5 * p);
            context.setTransform(ba * sp, bb * sp, bc * sp, bd * sp, e, g);
            context.globalAlpha = Math.min(1, fadeIn * (1 - p) * twinkle * q * intensity);
            context.drawImage(sprites.spark.img, -sprites.spark.ax, -sprites.spark.ay);
            continue;
        }

        const sprite =
            kind === KIND_CORE ? sprites.cores[f[o + VAR]] : sprites.flames[f[o + VAR]];

        // Flicker: height / width pulse out of phase with each other
        const flicker = Math.sin(age * 18 + phase * 2.7);
        const sy = s * (1 - 0.25 * p) * (1 + 0.1 * flicker);
        const sx = s * (1 - 0.35 * p) * (1 + 0.08 * flicker) * f[o + MIR];

        // Lean the flame into its sideways motion with a shear (no trig).
        const speed = -f[o + VY];
        let k = (0.5 * vx) / speed;
        if (k > 0.6) k = 0.6;
        else if (k < -0.6) k = -0.6;
        const lc = -k * sy;

        context.setTransform(
            ba * sx,
            bb * sx,
            ba * lc + bc * sy,
            bb * lc + bd * sy,
            e,
            g
        );
        context.globalAlpha = Math.min(
            1,
            (kind === KIND_CORE ? 1 : 0.9) * fadeIn * fade * q * intensity
        );
        context.drawImage(sprite.img, -sprite.ax, -sprite.ay);
    }

    // Restores transform, alpha and composite mode for the engine.
    context.restore();
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function FireLayer({ canvasRef, rootRef, groupId, profile, size, variant }) {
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
            state: createFireState(layerProfile, size),
            draw: drawFire,
            layerId: "fire",
        });
    }, [groupId, profile, rootRef, size, variant]);

    return null;
}