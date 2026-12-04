export const AURA_SIZES = Object.freeze({
    sm: Object.freeze({ particleScale: 0.42, maxParticles: 28 }),
    md: Object.freeze({ particleScale: 0.72, maxParticles: 58 }),
    lg: Object.freeze({ particleScale: 1, maxParticles: 92 })
});

export const AURA_PROFILES = Object.freeze({
    architect: Object.freeze({
        id: "architect",
        tier: 5,
        colors: Object.freeze({ core: "#fffbe9", mid: "#f5dda0", edge: "#a784ff", smoke: "#514072" }),
        spread: 0.82,
        particleCount: 112,
        riseSpeed: 0.48,
        flicker: 0.34,
        pulseSpeed: 0.72,
        blendMode: "screen",
        smokeRatio: 0.08,
        sparkCount: 38,
        sparkDirection: "rise",
        glowStrength: 1,
        shape: "architect",
        layers: Object.freeze({ flames: true, glow: true, shape: true, sparks: true })
    }),
    king: Object.freeze({
        id: "king",
        tier: 4,
        colors: Object.freeze({ core: "#fff5c3", mid: "#f4bd45", edge: "#bb2639", smoke: "#171015" }),
        spread: 0.69,
        particleCount: 94,
        riseSpeed: 0.57,
        flicker: 0.58,
        pulseSpeed: 0.64,
        blendMode: "screen",
        smokeRatio: 0.24,
        sparkCount: 31,
        sparkDirection: "rise",
        glowStrength: 0.9,
        shape: "king",
        layers: Object.freeze({ flames: true, glow: true, shape: true, sparks: true })
    }),
    killer: Object.freeze({
        id: "killer",
        tier: 3,
        colors: Object.freeze({ core: "#fff0ed", mid: "#ef334e", edge: "#690e20", smoke: "#0b090d" }),
        spread: 0.66,
        particleCount: 82,
        riseSpeed: 0.92,
        flicker: 1,
        pulseSpeed: 1.18,
        blendMode: "screen",
        smokeRatio: 0.14,
        sparkCount: 30,
        sparkDirection: "both",
        glowStrength: 0.84,
        shape: "killer",
        layers: Object.freeze({ flames: true, glow: true, shape: true, sparks: true })
    }),
    deadEye: Object.freeze({
        id: "deadEye",
        tier: 2,
        colors: Object.freeze({ core: "#f0ffff", mid: "#69f1e7", edge: "#087f9b", smoke: "#073b48" }),
        spread: 0.48,
        particleCount: 58,
        riseSpeed: 0.46,
        flicker: 0.22,
        pulseSpeed: 0.48,
        blendMode: "screen",
        smokeRatio: 0,
        sparkCount: 24,
        sparkDirection: "inward",
        glowStrength: 0.72,
        shape: "deadEye",
        layers: Object.freeze({ flames: true, glow: true, shape: true, sparks: true })
    }),
    titan: Object.freeze({
        id: "titan",
        tier: 1,
        colors: Object.freeze({ core: "#fff0ae", mid: "#ef812e", edge: "#633018", smoke: "#26170e" }),
        spread: 0.4,
        particleCount: 48,
        riseSpeed: 0.3,
        flicker: 0.3,
        pulseSpeed: 0.42,
        blendMode: "screen",
        smokeRatio: 0.18,
        sparkCount: 17,
        sparkDirection: "rise",
        glowStrength: 0.62,
        shape: "titan",
        layers: Object.freeze({ flames: true, glow: true, shape: true, sparks: true })
    })
});

export function getAuraProfile(badge) {
    return AURA_PROFILES[badge] || null;
}
