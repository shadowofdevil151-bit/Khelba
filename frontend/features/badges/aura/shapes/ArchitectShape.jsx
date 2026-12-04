"use client";

import { useId } from "react";

export default function ArchitectShape() {
    const id = useId().replace(/:/g, "");
    const filterId = `architect-halo-${id}`;
    const goldId = `architect-gold-${id}`;
    const prismId = `architect-prism-${id}`;
    return (
        <svg className="badge-aura__shape badge-aura__shape--architect" viewBox="0 0 160 160" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id={goldId} x1="20" y1="20" x2="140" y2="145" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#fffef0"/><stop offset=".48" stopColor="#f4d88b"/><stop offset="1" stopColor="#b58cff"/>
                </linearGradient>
                <linearGradient id={prismId} x1="24" y1="40" x2="138" y2="118" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#8ef8ff"/><stop offset=".48" stopColor="#f4d88b"/><stop offset="1" stopColor="#e9a5ff"/>
                </linearGradient>
                <filter id={filterId} x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="1.8" result="blur"/>
                    <feTurbulence baseFrequency=".018" numOctaves="2" seed="5" type="fractalNoise" result="heat"/>
                    <feDisplacementMap in="SourceGraphic" in2="heat" scale="1.8" xChannelSelector="R" yChannelSelector="G"/>
                    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
            </defs>
            <g className="badge-aura__shape-rotor" filter={`url(#${filterId})`} stroke={`url(#${goldId})`}>
                <circle cx="80" cy="80" r="63" strokeWidth="1.2" strokeDasharray="1 5"/>
                <circle cx="80" cy="80" r="72" strokeWidth=".7" strokeOpacity=".7"/>
                <path d="m80 8 8 14-8 14-8-14zm0 116 8 14-8 14-8-14zM8 80l14-8 14 8-14 8zm116 0 14-8 14 8-14 8z" stroke={`url(#${prismId})`} strokeWidth="1.2"/>
                <path d="m30 30 9 2 2 9-9-2zm89 89 9 2 2 9-9-2zM130 30l-9 2-2 9 9-2zM41 119l-9 2-2 9 9-2z" strokeWidth="1"/>
            </g>
            <g className="badge-aura__shape-fragments" fill="#fff6d8" filter={`url(#${filterId})`}>
                <path d="m24 52 4-7 4 7-4 7zm104 50 4-7 4 7-4 7zM48 20l3-5 3 5-3 5zm62 116 3-5 3 5-3 5z"/>
            </g>
        </svg>
    );
}
