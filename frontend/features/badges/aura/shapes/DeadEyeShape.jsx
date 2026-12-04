"use client";

import { useId } from "react";

export default function DeadEyeShape() {
    const id = useId().replace(/:/g, "");
    const eyeId = `deadeye-iris-${id}`;
    const filterId = `deadeye-sight-${id}`;
    return (
        <svg className="badge-aura__shape badge-aura__shape--deadeye" viewBox="0 0 160 160" fill="none" aria-hidden="true">
            <defs>
                <radialGradient id={eyeId} cx="0" cy="0" r="1" gradientTransform="matrix(0 16 -28 0 80 38)" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#fff"/><stop offset=".4" stopColor="#87fff4"/><stop offset="1" stopColor="#0587a0" stopOpacity=".2"/>
                </radialGradient>
                <filter id={filterId} x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="1.8" result="blur"/>
                    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
            </defs>
            <g className="badge-aura__eagle-eyes" filter={`url(#${filterId})`} stroke="#a9fff7">
                <path d="M17 40c14-18 35-22 55-4-17 18-40 20-55 4Z" fill={`url(#${eyeId})`} fillOpacity=".75" strokeWidth="1.8"/>
                <path d="M88 36c20-18 41-14 55 4-15 16-38 14-55-4Z" fill={`url(#${eyeId})`} fillOpacity=".75" strokeWidth="1.8"/>
                <path d="M37 39c7-4 15-4 22 0m43-1c7-4 15-4 22 0" stroke="#efffff" strokeWidth="1.2" strokeLinecap="round"/>
                <circle cx="48" cy="40" r="3" fill="#eaffff"/><circle cx="112" cy="40" r="3" fill="#eaffff"/>
                <path d="M80 18v15m-8 0h16M80 67v11m-6-5h12M16 91h16m96 0h16" strokeWidth="1" strokeDasharray="2 4" opacity=".6"/>
                <path className="badge-aura__scan-line" d="M25 57h110" stroke="#e5ffff" strokeWidth="1"/>
            </g>
        </svg>
    );
}
