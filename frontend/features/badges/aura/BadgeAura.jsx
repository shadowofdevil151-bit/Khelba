"use client";

import { useId, useRef } from "react";
import { getPlayerBadgeInfo } from "./auraTypes";
import { getAuraProfile } from "./auraProfiles";
import FlameLayer from "./layers/FlameLayer";
import GlowLayer from "./layers/GlowLayer";
import ShapeLayer from "./layers/ShapeLayer";
import SparkLayer from "./layers/SparkLayer";
import CardAuraShape from "./shapes/CardAuraShape";
import useReducedMotion from "./useReducedMotion";

function ActiveBadgeAura({ profile, size, variant, className, children }) {
    const rootRef = useRef(null);
    const groupId = useId().replace(/:/g, "");
    const reducedMotion = useReducedMotion();

    const style = {
        "--aura-core": profile.colors.core,
        "--aura-mid": profile.colors.mid,
        "--aura-edge": profile.colors.edge,
        "--aura-smoke": profile.colors.smoke,
        "--aura-strength": profile.glowStrength,
        "--aura-pulse-duration": `${Math.max(1.2, 1.35 / profile.pulseSpeed)}s`,
        "--aura-spread": profile.spread
    };

    return (
        <span
            ref={rootRef}
            className={`badge-aura badge-aura--${size} badge-aura--${profile.id} badge-aura--${variant} ${className}`}
            data-badge={profile.id}
            data-aura-variant={variant}
            data-aura-group={groupId}
            data-aura-quality="1"
            style={style}
        >
            {profile.layers.glow && <GlowLayer profile={profile}/>}
            {!reducedMotion && profile.layers.flames && <FlameLayer rootRef={rootRef} groupId={groupId} profile={profile} size={size} variant={variant}/>}
            {!reducedMotion && profile.layers.sparks && <SparkLayer rootRef={rootRef} groupId={groupId} profile={profile} size={size} variant={variant}/>}
            {!reducedMotion && profile.layers.shape && (variant === "card" ? <CardAuraShape badge={profile.id}/> : <ShapeLayer badge={profile.shape}/>)}
            <span className="badge-aura__content">{children}</span>
        </span>
    );
}

export default function BadgeAura({ badge, auraEnabled, size = "md", variant = "avatar", className = "", children }) {
    const info = getPlayerBadgeInfo({ badge, auraEnabled });
    const profile = getAuraProfile(info.badge);
    if (!profile || !info.auraEnabled) return children;
    return <ActiveBadgeAura profile={profile} size={size} variant={variant} className={className}>{children}</ActiveBadgeAura>;
}
