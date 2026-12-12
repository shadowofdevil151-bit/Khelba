// features/rulebook/components/BattleBadgesSection.jsx
"use client";
import { useState } from "react";
import BadgeAura from "@/components/BadgeAura";
import { BATTLE_BADGES } from "../data/battleBadges";
import BadgePopup from "./BadgePopup";

export default function BattleBadgesSection() {
  const [selectedBadge, setSelectedBadge] = useState(null);

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-b from-[#0a0a0f] via-[#0d0d15] to-[#0a0a0f] p-4 sm:p-8">
        {/* Ambient background glows */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 top-10 h-64 w-64 rounded-full bg-rose-600/10 blur-[100px]" />
          <div className="absolute -right-20 bottom-10 h-64 w-64 rounded-full bg-amber-600/10 blur-[100px]" />
          <div className="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-600/5 blur-[120px]" />
        </div>

        {/* Section header */}
        <div className="relative mb-6 text-center sm:mb-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-rose-300/70 sm:text-xs">
            Chapter I
          </p>
          <h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">
            Battle Badges
          </h2>
          <p className="mt-2 text-xs text-white/50 sm:text-sm">
            যুদ্ধক্ষেত্রের খেতাবসমূহ · The Hierarchy of the Arena
          </p>
        </div>

        {/* Badge list */}
        <div className="relative space-y-3 sm:space-y-4">
          {BATTLE_BADGES.map((badge) => (
            <div
              key={badge.id}
              className={`group relative overflow-hidden rounded-2xl border ${badge.theme.border} bg-gradient-to-r ${badge.theme.gradient} p-4 transition-all duration-500 hover:scale-[1.01] active:scale-[0.99] sm:p-5 ${badge.theme.glow}`}
            >
              {/* Shimmering border effect on hover */}
              <div
                className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                  background: `linear-gradient(110deg, transparent 30%, rgba(${badge.theme.glowColor}, 0.15) 50%, transparent 70%)`,
                  backgroundSize: "200% 100%",
                  animation: "shimmer 3s infinite linear",
                }}
              />

              {/* Ambient glow behind avatar */}
              <div
                className="pointer-events-none absolute -left-10 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full blur-3xl opacity-30 transition-opacity duration-500 group-hover:opacity-50"
                style={{ backgroundColor: `rgba(${badge.theme.glowColor}, 0.4)` }}
              />
              <div
                className="pointer-events-none absolute -right-10 top-1/2 h-32 w-32 -translate-y-1/2 rounded-full blur-3xl opacity-10 transition-opacity duration-500 group-hover:opacity-30"
                style={{ backgroundColor: `rgba(${badge.theme.glowColor}, 0.3)` }}
              />

              {/* MOBILE LAYOUT */}
              <div className="flex flex-col items-center gap-3 sm:hidden">
                <div className="relative flex items-center justify-center">
                  <BadgeAura badge={badge.id} auraEnabled={true} size="md" variant="figure">
                    <img
                      src={`/badge-avatars/${badge.id}.svg`}
                      alt={badge.name}
                      className="h-14 w-14 object-contain drop-shadow-lg"
                    />
                  </BadgeAura>
                </div>
                <div className="w-full text-center">
                  <div className="flex items-center justify-center gap-2">
                    <h3
                      className={`text-lg font-black font-serif uppercase tracking-wider ${badge.theme.text}`}
                      style={{
                        textShadow: `0 0 10px rgba(${badge.theme.glowColor}, 0.9), 0 0 20px rgba(${badge.theme.glowColor}, 0.6), 0 0 30px rgba(${badge.theme.glowColor}, 0.4)`,
                      }}
                    >
                      {badge.name}
                    </h3>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-bold text-white/50">
                      Tier {badge.tier}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] italic text-white/50">
                    {badge.teaser}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedBadge(badge)}
                  className={`w-full rounded-xl border px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all active:scale-95 ${badge.theme.button}`}
                >
                  Reveal Lore
                </button>
              </div>

              {/* DESKTOP LAYOUT */}
              <div className="relative hidden items-center gap-5 sm:flex">
                <div className="shrink-0 relative flex items-center justify-center">
                  <BadgeAura badge={badge.id} auraEnabled={true} size="md" variant="figure">
                    <img
                      src={`/badge-avatars/${badge.id}.svg`}
                      alt={badge.name}
                      className="h-16 w-16 object-contain drop-shadow-lg"
                    />
                  </BadgeAura>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3
                      className={`text-xl font-black font-serif uppercase tracking-wider ${badge.theme.text}`}
                      style={{
                        textShadow: `0 0 10px rgba(${badge.theme.glowColor}, 0.9), 0 0 20px rgba(${badge.theme.glowColor}, 0.6), 0 0 30px rgba(${badge.theme.glowColor}, 0.4)`,
                      }}
                    >
                      {badge.name}
                    </h3>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-white/50">
                      Tier {badge.tier}
                    </span>
                  </div>
                  <p className="mt-1 text-xs italic text-white/50">
                    {badge.teaser}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedBadge(badge)}
                  className={`shrink-0 rounded-xl border px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all active:scale-95 ${badge.theme.button}`}
                >
                  Reveal Lore
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Shimmer animation CSS */}
        <style>{`
          @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
          }
        `}</style>
      </section>

      {/* Popup modal */}
      <BadgePopup badge={selectedBadge} onClose={() => setSelectedBadge(null)} />
    </>
  );
}