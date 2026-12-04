"use client";

import { useId } from "react";

export default function TitanShape() {
    const id = useId().replace(/:/g, "");
    const filterId = `titan-crack-glow-${id}`;
    return (
        <svg className="badge-aura__shape badge-aura__shape--titan" viewBox="0 0 160 160" fill="none" aria-hidden="true">
            <defs>
                <filter id={filterId} x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="2" result="blur"/>
                    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
                <linearGradient id={`titan-cracks-${id}`} x1="42" y1="87" x2="119" y2="152" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#fff0ae"/><stop offset=".5" stopColor="#ef812e"/><stop offset="1" stopColor="#633018"/>
                </linearGradient>
            </defs>
            <g className="badge-aura__cracked-ground" filter={`url(#${filterId})`} stroke={`url(#titan-cracks-${id})`} strokeLinecap="round" strokeLinejoin="round">
                <path d="M23 118h21l8-12 8 20 9-10h14m62 2h-19l-9-14-8 24-9-12H81" strokeWidth="2"/>
                <path d="m54 108 7-13 5 13m28 6 8-20 8 18m-41 22 8-12 8 12m-33-2 8-9m32 3 8-8" strokeWidth="1.2" opacity=".75"/>
                <path d="M21 132c18 11 38 16 59 16s41-5 59-16" strokeWidth="1.3" opacity=".55"/>
            </g>
        </svg>
    );
}
