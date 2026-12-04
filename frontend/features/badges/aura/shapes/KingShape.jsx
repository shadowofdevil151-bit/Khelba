"use client";

import { useId } from "react";

export default function KingShape() {
    const id = useId().replace(/:/g, "");
    const filterId = `king-crown-glow-${id}`;
    const crownId = `king-crown-fill-${id}`;
    return (
        <svg className="badge-aura__shape badge-aura__shape--king" viewBox="0 0 160 160" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id={crownId} x1="34" y1="12" x2="122" y2="62" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#fff5c3"/><stop offset=".5" stopColor="#f4bd45"/><stop offset="1" stopColor="#bb2639"/>
                </linearGradient>
                <filter id={filterId} x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="2.5" result="blur"/>
                    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
            </defs>
            <g className="badge-aura__king-crown" filter={`url(#${filterId})`} stroke={`url(#${crownId})`} strokeLinejoin="round">
                <path d="m40 45-8-28 25 17 22-27 21 28 27-16-9 29c-24 10-53 10-78-3Z" fill="#f2bc48" fillOpacity=".15" strokeWidth="2.2"/>
                <path d="M42 45h75l-5 10c-21 7-43 7-65 0z" fill="#761b24" strokeWidth="1.4"/>
                <circle cx="32" cy="17" r="3" fill="#fff2b0"/><circle cx="79" cy="7" r="3.5" fill="#fff2b0"/><circle cx="127" cy="19" r="3" fill="#fff2b0"/>
                <path d="M29 70c-12 21-13 40-4 61m106-61c12 21 13 40 4 61" stroke="#1b1015" strokeWidth="8" strokeLinecap="round" opacity=".8"/>
            </g>
        </svg>
    );
}
