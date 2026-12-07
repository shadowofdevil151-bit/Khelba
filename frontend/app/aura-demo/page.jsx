"use client";

import { useEffect, useState } from "react";
import BadgeAura from "@/components/BadgeAura";
import { AuraEngine } from "@/features/badges/aura/AuraEngine";
import { AURA_PROFILES } from "@/features/badges/aura/auraProfiles";
import { BADGE_IDS } from "@/features/badges/aura/auraTypes";

const NAMES = {
    architect: "Architect",
    king: "King",
    killer: "Killer",
    deadEye: "Deadeye",
    titan: "Titan"
};
const QUALITY_OPTIONS = ["device", "high", "medium", "low"];

function Avatar({ badge, size }) {
    const dimensions = size === "lg" ? "h-24 w-24" : "h-14 w-14";
    return <img
        src={`/badge-avatars/${badge}.svg`}
        alt=""
        className={`${dimensions} rounded-full border border-white/20 bg-white/[.06] object-cover`}
        width={size === "lg" ? 96 : 56}
        height={size === "lg" ? 96 : 56}
        loading="lazy"
        decoding="async"
    />;
}

export default function AuraDemoPage() {
    const [quality, setQuality] = useState("device");
    const [motion, setMotion] = useState("system");

    useEffect(() => {
        AuraEngine.setQualityOverride(quality === "device" ? null : quality);
        return () => AuraEngine.setQualityOverride(null);
    }, [quality]);

    useEffect(() => {
        AuraEngine.setReducedMotionOverride(motion === "system" ? null : motion === "reduced");
        return () => AuraEngine.setReducedMotionOverride(null);
    }, [motion]);

    return (
        <main className="min-h-screen bg-[#08090d] px-4 py-8 text-white sm:px-8">
            <header className="mx-auto mb-8 max-w-5xl text-center">
                <p className="text-xs font-bold uppercase tracking-[.32em] text-zinc-400">Khelba · Aura lab</p>
                <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">Badge Aura Showcase</h1>
                <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
                    Compare each badge portrait with its circular fire aura at large and medium sizes, plus the lightweight leaderboard row treatment.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs text-zinc-300">
                        Quality
                        <select value={quality} onChange={(event) => setQuality(event.target.value)} className="bg-transparent text-white outline-none">
                            {QUALITY_OPTIONS.map((item) => <option key={item} value={item} className="bg-[#14161b]">{item}</option>)}
                        </select>
                    </label>
                    <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-3 py-2 text-xs text-zinc-300">
                        Motion
                        <select value={motion} onChange={(event) => setMotion(event.target.value)} className="bg-transparent text-white outline-none">
                            <option value="system" className="bg-[#14161b]">system preference</option>
                            <option value="reduced" className="bg-[#14161b]">reduced motion</option>
                            <option value="full" className="bg-[#14161b]">full motion</option>
                        </select>
                    </label>
                </div>
            </header>

            <section aria-label="Badge aura comparison" className="mx-auto grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {BADGE_IDS.map((badge) => {
                    const profile = AURA_PROFILES[badge];
                    return (
                        <article key={badge} className="rounded-2xl border border-white/10 bg-white/[.025] p-4 sm:p-5">
                            <div className="flex items-baseline justify-between gap-3">
                                <h2 className="text-lg font-extrabold">{NAMES[badge]}</h2>
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">Tier {profile.tier}</span>
                            </div>
                            <div className="mt-6 grid grid-cols-2 gap-3">
                                {["lg", "md"].map((size) => (
                                    <div key={size} className="flex min-h-44 flex-col items-center justify-end rounded-xl border border-white/[.06] bg-black/20 pb-4 pt-12">
                                        <BadgeAura badge={badge} auraEnabled size={size} variant="figure" reducedMotionOverride={motion === "system" ? undefined : motion === "reduced"}>
                                            <Avatar badge={badge} size={size}/>
                                        </BadgeAura>
                                        <span className="mt-3 text-[10px] uppercase tracking-widest text-zinc-500">Avatar · {size}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-3 overflow-visible rounded-xl border border-white/[.06] bg-black/20">
                                <BadgeAura
                                    badge={badge}
                                    auraEnabled
                                    size="sm"
                                    variant="row"
                                    className="aura-demo-row"
                                    style={{ "--aura-row-delay": `${-BADGE_IDS.indexOf(badge) * 750}ms` }}
                                    reducedMotionOverride={motion === "system" ? undefined : motion === "reduced"}
                                >
                                    <div className="flex min-h-12 items-center gap-3 px-3 py-2">
                                        <img src={`/badge-avatars/${badge}.svg`} alt="" className="h-8 w-8 rounded-full border border-white/20 object-cover" width={32} height={32} loading="lazy" decoding="async"/>
                                        <span className="text-xs font-semibold">{NAMES[badge]} · leaderboard row</span>
                                    </div>
                                </BadgeAura>
                            </div>
                        </article>
                    );
                })}
            </section>
            <p className="mx-auto mt-8 max-w-3xl text-center text-xs text-zinc-500">
                Badge ownership and display preference remain server-owned. Badge art stays clipped inside the avatar circle, with the aura rendered around it.
            </p>
        </main>
    );
}
