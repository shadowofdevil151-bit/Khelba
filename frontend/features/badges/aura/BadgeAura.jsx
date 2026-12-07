"use client";

import { useEffect, useId, useRef } from "react";
import { getPlayerBadgeInfo } from "./auraTypes";
import { getAuraProfile } from "./auraProfiles";
import { AuraEngine } from "./AuraEngine";
import BoltLayer from "./layers/BoltLayer";
import FireLayer from "./layers/FireLayer"; // <-- CHANGED
import GlowLayer from "./layers/GlowLayer";
import SparkLayer from "./layers/SparkLayer";
import useReducedMotion from "./useReducedMotion";

function ActiveBadgeAura({ profile, size, variant, className, children, style, reducedMotionOverride }) {
    const rootRef = useRef(null);
    const canvasRef = useRef(null);
    const groupId = useId().replace(/:/g, "");
    const prefersReducedMotion = useReducedMotion();
    const reducedMotion = reducedMotionOverride ?? prefersReducedMotion;

    const auraStyle = {
        "--aura-core": profile.colors.core,
        "--aura-mid": profile.colors.mid,
        "--aura-edge": profile.colors.edge,
        "--aura-smoke": profile.colors.smoke,
        "--aura-strength": profile.glowStrength,
        "--aura-pulse-duration": `${Math.max(1.2, 1.35 / profile.pulseSpeed)}s`,
        "--aura-spread": profile.spread,
        ...style
    };

    useEffect(() => AuraEngine.registerRoot({ root: rootRef.current, groupId, variant }), [groupId, variant]);

    return (
        <span
            ref={rootRef}
            className={`badge-aura badge-aura--${size} badge-aura--${profile.id} badge-aura--${variant} !overflow-visible ${className}`}
            data-badge={profile.id}
            data-aura-variant={variant}
            data-aura-group={groupId}
            data-aura-quality="static"
            data-aura-motion={reducedMotion ? "reduced" : "full"}
            style={auraStyle}
        >
            {/* Layer 0: Background CSS Glow */}
            
            {/* Layer 1: Canvas (Fire & Sparks) */}
            {!reducedMotion && (
                <canvas ref={canvasRef} className={`badge-aura__canvas${variant === "card" ? " badge-aura__canvas--card" : ""}`} aria-hidden="true"/>
            )}
            
            {/* CHANGED: Use FireLayer */}
            {!reducedMotion && profile.layers.flames && (
                <FireLayer canvasRef={canvasRef} rootRef={rootRef} groupId={groupId} profile={profile} size={size} variant={variant}/>
            )}
            
            {/* Layer 2: The Badge SVG */}
            <span className="badge-aura__content relative z-20">{children}</span>
            
            {/* Layer 3: Foreground Sparks & Lightning */}
            {!reducedMotion && profile.layers.sparks && (
                <SparkLayer canvasRef={canvasRef} rootRef={rootRef} groupId={groupId} profile={profile} size={size} variant={variant}/>
            )}
            {!reducedMotion && profile.layers.bolts && (
                <BoltLayer canvasRef={canvasRef} rootRef={rootRef} groupId={groupId} profile={profile} size={size} variant={variant}/>
            )}
        </span>
    );
}

export default function BadgeAura({
    badge,
    auraEnabled,
    size = "md",
    variant = "avatar",
    className = "",
    style,
    reducedMotionOverride,
    children
}) {
    const info = getPlayerBadgeInfo({ badge, auraEnabled });
    const profile = getAuraProfile(info.badge);
    if (!profile || !info.auraEnabled) return children;
    const normalizedVariant = variant === "figure" ? "avatar" : variant;
    return (
        <ActiveBadgeAura
            profile={profile}
            size={size}
            variant={normalizedVariant}
            className={className}
            style={style}
            reducedMotionOverride={reducedMotionOverride}
        >
            {children}
        </ActiveBadgeAura>
    );
}