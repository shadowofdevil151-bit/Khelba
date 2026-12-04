"use client";

import BadgeAura from "@/components/BadgeAura";
import { AURA_PROFILES } from "@/features/badges/aura/auraProfiles";
import { BADGE_IDS } from "@/features/badges/aura/auraTypes";

const NAMES = {
    architect: "Architect",
    king: "King",
    killer: "Killer",
    deadEye: "Deadeye",
    titan: "Titan"
};

export default function AuraDemoPage() {
    return (
        <main className="min-h-screen bg-[#08090d] px-4 py-10 text-white sm:px-8">
            <header className="mx-auto mb-10 max-w-5xl text-center">
                <p className="text-xs font-bold uppercase tracking-[.32em] text-amber-300/70">Khelba · Arena effects</p>
                <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">Badge Aura Showcase</h1>
                <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
                    Five procedural aura tiers. Each one is generated with canvas particles, SVG energy shapes, and layered light.
                </p>
            </header>
            <section aria-label="Compare badge auras" className="mx-auto grid max-w-6xl grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {BADGE_IDS.map((badge) => {
                    const profile = AURA_PROFILES[badge];
                    return (
                        <article key={badge} className={`aura-demo-card aura-demo-card--${badge}`}>
                            <BadgeAura badge={badge} auraEnabled size="lg" className="aura-demo-card__aura">
                                <span className="aura-demo-card__avatar">{badge.slice(0, 1).toUpperCase()}</span>
                            </BadgeAura>
                            <h2 className="mt-5 text-lg font-extrabold">{NAMES[badge]}</h2>
                            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[.18em] text-zinc-500">Tier {profile.tier}</p>
                            <p className="mt-2 text-xs leading-5 text-zinc-400">Spread {Math.round(profile.spread * 100)}% · {profile.particleCount} flame particles</p>
                        </article>
                    );
                })}
            </section>
            <p className="mx-auto mt-8 max-w-3xl text-center text-xs text-zinc-500">
                This page is a visual comparison only; badge assignment and aura preferences remain server-owned.
            </p>
        </main>
    );
}
