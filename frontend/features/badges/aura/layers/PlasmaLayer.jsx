"use client";

import { useEffect } from "react";
import { AuraEngine } from "../AuraEngine";
import { getAuraLayerProfile } from "../auraProfiles";

// We generate 12 flame tongues around the circle
const FLAME_COUNT = 12;

function createPlasmaState(profile) {
    const flames = Array.from({ length: FLAME_COUNT }, (_, i) => {
        // Spread them evenly around the circle
        const angle = (i / FLAME_COUNT) * Math.PI * 2;
        // Randomize their base properties so they don't look robotic
        return {
            angle,
            speed: 0.8 + Math.random() * 0.5,
            offset: Math.random() * 100,
            heightMult: 1.0 + Math.random() * 0.8, // Some flames are taller
            widthMult: 0.8 + Math.random() * 0.4,
        };
    });

    return { flames };
}

function drawPlasma(context, frame) {
    const { state, profile, width, height, time, quality } = frame;
    
    if (quality < 0.3) return; 

    const cx = width / 2;
    const cy = height / 2;
    const baseRadius = Math.min(width, height) * 0.25; 
    
    context.save();
    // 'lighter' makes overlapping flames glow brighter (white hot centers)
    context.globalCompositeOperation = "lighter"; 

    state.flames.forEach((flame) => {
        // The math to make the flame flicker up and down over time
        const timeScaled = time * 0.002 * flame.speed;
        const flicker = Math.sin(timeScaled + flame.offset) * 0.3 + 0.7; // 0.4 to 1.0
        
        // Calculate where the base of the flame starts on the circle
        const startX = cx + Math.cos(flame.angle) * (baseRadius * 0.8);
        const startY = cy + Math.sin(flame.angle) * (baseRadius * 0.8);
        
        // Calculate the tip of the flame. 
        // We push it outwards and heavily upwards (negative Y)
        const tipRadius = baseRadius * (1.0 + flicker * 0.8) * flame.heightMult;
        const tipX = cx + Math.cos(flame.angle) * tipRadius;
        const tipY = cy + Math.sin(flame.angle) * tipRadius - (baseRadius * flame.heightMult * flicker * 1.5);

        // Width of the flame at its base
        const width = baseRadius * 0.6 * flame.widthMult;

        // Perpendicular angle for the width control points
        const perpAngle = flame.angle + Math.PI / 2;
        const cp1x = startX + Math.cos(perpAngle) * width;
        const cp1y = startY + Math.sin(perpAngle) * width;
        const cp2x = startX - Math.cos(perpAngle) * width;
        const cp2y = startY - Math.sin(perpAngle) * width;

        // Draw the flame shape using Bezier curves
        context.beginPath();
        context.moveTo(startX, startY); // Start at base
        // Curve to the tip (with a slight wave)
        context.quadraticCurveTo(
            cp1x + Math.sin(timeScaled * 2) * 10, 
            cp1y - (baseRadius * 0.5), 
            tipX, 
            tipY
        );
        // Curve back down to the other side of the base
        context.quadraticCurveTo(
            cp2x - Math.sin(timeScaled * 2) * 10, 
            cp2y - (baseRadius * 0.5), 
            startX, 
            startY
        );
        context.closePath();

        // Create a gradient for the flame (White/Yellow at base -> Color at middle -> Transparent at tip)
        const gradient = context.createLinearGradient(startX, startY, tipX, tipY);
        gradient.addColorStop(0, profile.colors.core);     // White hot base
        gradient.addColorStop(0.4, profile.colors.mid);    // Main color
        gradient.addColorStop(0.8, profile.colors.edge);   // Darker edge
        gradient.addColorStop(1, "transparent");           // Fades out at the tip

        context.fillStyle = gradient;
        // Opacity also flickers
        context.globalAlpha = (0.6 + flicker * 0.4) * quality;
        
        context.fill();
    });

    context.restore();
}

export default function PlasmaLayer({ canvasRef, rootRef, groupId, profile, size, variant }) {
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
            state: createPlasmaState(layerProfile),
            draw: drawPlasma,
            layerId: "plasma"
        });
    }, [groupId, profile, rootRef, size, variant]);

    return null;
}