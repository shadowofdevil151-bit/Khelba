export const AURA_SIZES = Object.freeze({
    sm: Object.freeze({ particleScale: 0.38, maxParticles: 22 }),
    md: Object.freeze({ particleScale: 0.68, maxParticles: 48 }),
    lg: Object.freeze({ particleScale: 1, maxParticles: 76 })
});

export const AURA_PROFILES = Object.freeze({
    architect: Object.freeze({
        id: "architect",
        tier: 5,
        colors: Object.freeze({ core: "#ead4ff", mid: "#a855f7", edge: "#702dae", smoke: "#32194a" }),
        spread: 0.82,
        particleCount: 90,
        riseSpeed: 0.48,
        flicker: 0.34,
        pulseSpeed: 0.58,
        smokeRatio: 0.06,
        sparkCount: 26,
        sparkDirection: "orbit",
        glowStrength: 0.76,
        boltInterval: [2600, 4800],
        boltStyle: "arc",
        layers: Object.freeze({ flames: true, glow: true, sparks: true, bolts: true })
    }),
    deadEye: Object.freeze({
        id: "deadEye",
        tier: 2,
        // CHANGED: Now matches the green toxic theme of the SVG
        colors: Object.freeze({ core: "#d9ffd9", mid: "#22c55e", edge: "#15803d", smoke: "#144e1b" }),
        spread: 0.48,
        particleCount: 48,
        riseSpeed: 0.46,
        flicker: 0.18,
        pulseSpeed: 0.42,
        smokeRatio: 0,
        sparkCount: 16,
        sparkDirection: "inward",
        glowStrength: 0.62,
        boltInterval: [1900, 3600],
        boltStyle: "converge",
        layers: Object.freeze({ flames: true, glow: true, sparks: true, bolts: true })
    }),
    killer: Object.freeze({
        id: "killer",
        tier: 3,
        colors: Object.freeze({ core: "#ffb9c0", mid: "#ff2436", edge: "#a91b2b", smoke: "#45151d" }),
        spread: 0.66,
        particleCount: 70,
        riseSpeed: 0.92,
        flicker: 0.9,
        pulseSpeed: 1.08,
        smokeRatio: 0.12,
        sparkCount: 22,
        sparkDirection: "both",
        glowStrength: 0.7,
        boltInterval: [1200, 2300],
        boltStyle: "slash",
        layers: Object.freeze({ flames: true, glow: true, sparks: true, bolts: true })
    }),
    king: Object.freeze({
        id: "king",
        tier: 4,
        colors: Object.freeze({ core: "#fff1a8", mid: "#facc15", edge: "#a8840c", smoke: "#45370e" }),
        spread: 0.69,
        particleCount: 76,
        riseSpeed: 0.57,
        flicker: 0.48,
        pulseSpeed: 0.56,
        smokeRatio: 0.18,
        sparkCount: 24,
        sparkDirection: "rise",
        glowStrength: 0.74,
        boltInterval: [2500, 4200],
        boltStyle: "rising",
        layers: Object.freeze({ flames: true, glow: true, sparks: true, bolts: true })
    }),
    titan: Object.freeze({
        id: "titan",
        tier: 1,
        colors: Object.freeze({ core: "#ffd0a6", mid: "#f97316", edge: "#a84d13", smoke: "#44270f" }),
        spread: 0.4,
        particleCount: 40,
        riseSpeed: 0.3,
        flicker: 0.24,
        pulseSpeed: 0.36,
        smokeRatio: 0.16,
        sparkCount: 14,
        sparkDirection: "rise",
        glowStrength: 0.55,
        boltInterval: [4200, 7000],
        boltStyle: "heavy",
        layers: Object.freeze({ flames: true, glow: true, sparks: true, bolts: true })
    })
});

export function getAuraProfile(badge) {
    return AURA_PROFILES[badge] || null;
}

export function getAuraLayerProfile(profile, element) {
    const styles = getComputedStyle(element);
    return {
        ...profile,
        colors: {
            core: styles.getPropertyValue("--aura-core").trim() || profile.colors.core,
            mid: styles.getPropertyValue("--aura-mid").trim() || profile.colors.mid,
            edge: styles.getPropertyValue("--aura-edge").trim() || profile.colors.edge,
            smoke: styles.getPropertyValue("--aura-smoke").trim() || profile.colors.smoke
        }
    };
}
