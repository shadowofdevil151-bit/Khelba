"use client";

import { useId } from "react";

function BadgeDetails({ badge }) {
    if (badge === "architect") {
        return <g className="badge-aura__card-detail">
            <path d="m500 4 22 32-22 32-22-32L500 4Zm0 428 22 32-22 32-22-32 22-32ZM4 250l32-22 32 22-32 22-32-22Zm928 0 32-22 32 22-32 22-32-22Z" stroke="var(--aura-core)" strokeWidth="2"/>
            <path d="M92 42 160 110m680 280 68 68M908 42l-68 68M160 390l-68 68M240 34l24 26-24 26-24-26 24-26Zm520 340 24 26-24 26-24-26 24-26Z" stroke="var(--aura-edge)" strokeWidth="1.5"/>
        </g>;
    }

    if (badge === "king") {
        return <g className="badge-aura__card-detail">
            <path d="M350 34 320-32 408 10 500-72 592 10 680-32 650 34c-92 34-208 34-300 0Z" stroke="var(--aura-core)" strokeWidth="3" strokeLinejoin="round"/>
            <path d="M360 40h280m-245 12h210" stroke="var(--aura-mid)" strokeWidth="2"/>
            <path d="M88 34c55-90 110-112 168-106m656 106c-55-90-110-112-168-106" stroke="var(--aura-edge)" strokeWidth="2"/>
        </g>;
    }

    if (badge === "killer") {
        return <g className="badge-aura__card-detail">
            <path d="M14 225 62 203 38 159 104 177 132 91 168 174 216 134 224 202M986 225 938 203 962 159 896 177 868 91 832 174 784 134 776 202" stroke="var(--aura-mid)" strokeWidth="3" strokeLinejoin="round"/>
            <path d="M130 360c68-88 132-100 204-82m536 82c-68-88-132-100-204-82M260 120l42 18m438-18-42 18" stroke="var(--aura-edge)" strokeWidth="2"/>
            <path d="m138 90 22-20 22 20-22 10zm724 0-22-20-22 20 22 10Z" fill="var(--aura-core)" stroke="none"/>
        </g>;
    }

    if (badge === "deadEye") {
        return <g className="badge-aura__card-detail">
            <path d="M110 8c46-50 104-50 150 0-46 36-104 36-150 0Zm630 0c46-50 104-50 150 0-46 36-104 36-150 0Z" stroke="var(--aura-core)" strokeWidth="2.5"/>
            <circle cx="185" cy="8" r="13" stroke="var(--aura-mid)" strokeWidth="2"/><circle cx="815" cy="8" r="13" stroke="var(--aura-mid)" strokeWidth="2"/>
            <path d="M48 18h140m624 0h140M500-10v38m0 444v38" stroke="var(--aura-edge)" strokeWidth="1.5" strokeDasharray="5 9"/>
            <path d="M250 20h500" stroke="var(--aura-core)" strokeWidth="1.5"/>
        </g>;
    }

    return <g className="badge-aura__card-detail">
        <path d="M34 492h186l45-54 42 66 47-42 43 52 50-78 48 78 43-52 47 42 42-66 45 54h186" stroke="var(--aura-mid)" strokeWidth="3" strokeLinejoin="round"/>
        <path d="m180 500 38-42 24 32 30-58m548 68-38-42-24 32-30-58M372 500l38-43 31 30m188 13-38-43-31 30" stroke="var(--aura-edge)" strokeWidth="2"/>
        <path d="M70 498c110 38 250 42 430 42s320-4 430-42" stroke="var(--aura-core)" strokeWidth="2"/>
    </g>;
}

export default function CardAuraShape({ badge }) {
    const filterId = `aura-card-glow-${useId().replace(/:/g, "")}`;

    return (
        <svg className="badge-aura__card-shape" viewBox="0 0 1000 500" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <defs>
                <filter id={filterId} x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur"/>
                    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
            </defs>
            <g filter={`url(#${filterId})`} strokeLinecap="round" strokeLinejoin="round">
                    <path className="badge-aura__card-outline" d="M82 486c-34 0-58-24-58-58V72c0-34 24-58 58-58h836c34 0 58 24 58 58v356c0 34-24 58-58 58H82Z" stroke="var(--aura-edge)" strokeWidth="2"/>
                    <path className="badge-aura__card-trace" d="M82 480c-26 0-44-18-44-44V66c0-26 18-44 44-44h836c26 0 44 18 44 44v370c0 26-18 44-44 44H82Z" stroke="var(--aura-mid)" strokeWidth="1.5"/>
                <BadgeDetails badge={badge}/>
            </g>
        </svg>
    );
}
