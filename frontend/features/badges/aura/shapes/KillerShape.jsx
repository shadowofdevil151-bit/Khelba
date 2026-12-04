"use client";

import { useId } from "react";

export default function KillerShape() {
    const id = useId().replace(/:/g, "");
    const filterId = `killer-dragon-glow-${id}`;
    const redId = `killer-dragon-red-${id}`;
    return (
        <svg className="badge-aura__shape badge-aura__shape--killer" viewBox="0 0 160 160" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id={redId} x1="25" y1="20" x2="136" y2="140" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#ff8d8d"/><stop offset=".5" stopColor="#e52341"/><stop offset="1" stopColor="#400914"/>
                </linearGradient>
                <filter id={filterId} x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="2.3" result="blur"/>
                    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
            </defs>
            <g filter={`url(#${filterId})`} stroke={`url(#${redId})`} strokeLinecap="round" strokeLinejoin="round">
                <path className="badge-aura__dragon-ribbon" d="M25 121c16-16 7-35-5-45 19 5 31 16 32 30 2 19-17 30-10 42 5 9 18 5 28 1" strokeWidth="2" opacity=".5"/>
                <path className="badge-aura__dragon-outline" d="m43 52 9-18 17 12 11-27 12 27 17-11 9 19-12 14-2 22-16 13-13-7-13 7-16-13-2-22zm17 19 8-5m25 5-8-5m-13 16 8 3-8 4-8-4z" strokeWidth="2.2"/>
                <path d="m52 34-4-15 17 10m45 5 4-15-17 10" strokeWidth="1.6"/>
                <path d="M62 112c-16 12-18 27-11 38m47-38c16 12 18 27 11 38" strokeWidth="1.2" opacity=".65"/>
            </g>
            <circle cx="68" cy="71" r="1.7" fill="#fff2ef"/><circle cx="92" cy="71" r="1.7" fill="#fff2ef"/>
        </svg>
    );
}
