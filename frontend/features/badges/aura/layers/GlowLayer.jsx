export default function GlowLayer({ profile }) {
    const style = {
        "--aura-core": profile.colors.core,
        "--aura-mid": profile.colors.mid,
        "--aura-edge": profile.colors.edge,
        "--aura-strength": profile.glowStrength,
        "--aura-pulse-duration": `${Math.max(1.2, 1.35 / profile.pulseSpeed)}s`
    };

    return <span className="badge-aura__glow" style={style} aria-hidden="true"/>;
}
