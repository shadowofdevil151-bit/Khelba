// features/rulebook/components/AcademicLevelsSection.jsx
"use client";
import { useState } from "react";
import { ACADEMIC_LEVELS } from "../data/academicLevels";
import LevelPopup from "./LevelPopup";

export default function AcademicLevelsSection() {
  const [selectedLevel, setSelectedLevel] = useState(null);

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-b from-[#0a0a0f] via-[#0d0d15] to-[#0a0a0f] p-4 sm:p-8">
        {/* Ambient background glows */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 top-10 h-64 w-64 rounded-full bg-sky-600/10 blur-[100px]" />
          <div className="absolute -right-20 bottom-10 h-64 w-64 rounded-full bg-violet-600/10 blur-[100px]" />
          <div className="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-600/5 blur-[120px]" />
        </div>

        {/* Section header */}
        <div className="relative mb-6 text-center sm:mb-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-sky-300/70 sm:text-xs">
            Chapter II
          </p>
          <h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">
            Academic Levels
          </h2>
          <p className="mt-2 text-xs text-white/50 sm:text-sm">
            জ্ঞানের জগতে অগ্রগতির স্তরসমূহ · The Path of Knowledge
          </p>
        </div>

        {/* Level list */}
        <div className="relative space-y-3 sm:space-y-4">
          {ACADEMIC_LEVELS.map((level) => (
            <div
              key={level.id}
              className={`group relative overflow-hidden rounded-2xl border ${level.theme.border} bg-gradient-to-r ${level.theme.gradient} p-4 transition-all duration-500 hover:scale-[1.01] active:scale-[0.99] sm:p-5 ${level.theme.glow}`}
            >
              {/* Shimmering border effect on hover */}
              <div
                className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                  background: `linear-gradient(110deg, transparent 30%, rgba(${level.theme.glowColor}, 0.15) 50%, transparent 70%)`,
                  backgroundSize: "200% 100%",
                  animation: "shimmer 3s infinite linear",
                }}
              />

              {/* Ambient glow behind avatar */}
              <div
                className="pointer-events-none absolute -left-10 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full blur-3xl opacity-30 transition-opacity duration-500 group-hover:opacity-50"
                style={{ backgroundColor: `rgba(${level.theme.glowColor}, 0.4)` }}
              />
              <div
                className="pointer-events-none absolute -right-10 top-1/2 h-32 w-32 -translate-y-1/2 rounded-full blur-3xl opacity-10 transition-opacity duration-500 group-hover:opacity-30"
                style={{ backgroundColor: `rgba(${level.theme.glowColor}, 0.3)` }}
              />

              {/* MOBILE LAYOUT: Stacked Vertically */}
              <div className="flex flex-col items-center gap-3 sm:hidden">
                <div className="relative flex items-center justify-center">
                  {/* Rotating Rune Ring */}
                  <div
                    className="absolute inset-[-18%] rounded-full border border-dashed opacity-40"
                    style={{
                      borderColor: `rgba(${level.theme.glowColor}, 0.6)`,
                      animation: `spin 15s linear infinite`,
                    }}
                  />
                  <div
                    className="relative grid place-items-center rounded-full border-2 bg-black/80 h-16 w-16 overflow-hidden"
                    style={{
                      borderColor: `rgba(${level.theme.glowColor}, 0.7)`,
                      boxShadow: `0 0 15px rgba(${level.theme.glowColor}, 0.6), 0 0 30px rgba(${level.theme.glowColor}, 0.4), inset 0 0 15px rgba(${level.theme.glowColor}, 0.3)`,
                      animation: `lightning-pulse-${level.id} 2.5s ease-in-out infinite`,
                    }}
                  >
                    <img
                      src={`/academic-level-acatars/${level.id}.webp`}
                      alt={level.name}
                      className="h-full w-full rounded-full object-cover"
                    />
                  </div>
                </div>
                <div className="w-full text-center">
                  <div className="flex items-center justify-center gap-2">
                    <h3
                      className={`text-lg font-black font-serif uppercase tracking-wider ${level.theme.text}`}
                      style={{
                        textShadow: `0 0 10px rgba(${level.theme.glowColor}, 0.9), 0 0 20px rgba(${level.theme.glowColor}, 0.6), 0 0 30px rgba(${level.theme.glowColor}, 0.4)`,
                      }}
                    >
                      {level.name}
                    </h3>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-bold text-white/50">
                      Tier {level.tier}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] italic text-white/50">
                    {level.teaser}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedLevel(level)}
                  className={`w-full rounded-xl border px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all active:scale-95 ${level.theme.button}`}
                >
                  Reveal Lore
                </button>
              </div>

              {/* DESKTOP LAYOUT: Horizontal */}
              <div className="relative hidden items-center gap-5 sm:flex">
                <div className="shrink-0 relative flex items-center justify-center">
                  {/* Rotating Rune Ring */}
                  <div
                    className="absolute inset-[-20%] rounded-full border border-dashed opacity-40"
                    style={{
                      borderColor: `rgba(${level.theme.glowColor}, 0.6)`,
                      animation: `spin 15s linear infinite`,
                    }}
                  />
                  {/* Counter-rotating inner ring */}
                  <div
                    className="absolute inset-[-10%] rounded-full border opacity-20"
                    style={{
                      borderColor: `rgba(${level.theme.glowColor}, 0.4)`,
                      animation: `spin 20s linear infinite reverse`,
                    }}
                  />
                  <div
                    className="relative grid place-items-center rounded-full border-2 bg-black/80 h-20 w-20 overflow-hidden"
                    style={{
                      borderColor: `rgba(${level.theme.glowColor}, 0.8)`,
                      boxShadow: `0 0 20px rgba(${level.theme.glowColor}, 0.7), 0 0 40px rgba(${level.theme.glowColor}, 0.5), inset 0 0 20px rgba(${level.theme.glowColor}, 0.4)`,
                      animation: `lightning-pulse-${level.id} 2.5s ease-in-out infinite`,
                    }}
                  >
                    <img
                      src={`/academic-level-acatars/${level.id}.webp`}
                      alt={level.name}
                      className="h-full w-full rounded-full object-cover"
                    />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3
                      className={`text-xl font-black font-serif uppercase tracking-wider ${level.theme.text}`}
                      style={{
                        textShadow: `0 0 10px rgba(${level.theme.glowColor}, 0.9), 0 0 20px rgba(${level.theme.glowColor}, 0.6), 0 0 30px rgba(${level.theme.glowColor}, 0.4)`,
                      }}
                    >
                      {level.name}
                    </h3>
                    <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-white/50">
                      Tier {level.tier}
                    </span>
                  </div>
                  <p className="mt-1 text-xs italic text-white/50">
                    {level.teaser}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedLevel(level)}
                  className={`shrink-0 rounded-xl border px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all active:scale-95 ${level.theme.button}`}
                >
                  Reveal Lore
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Dynamic Lightning glow CSS & Shimmer animation */}
        <style>{`
          ${ACADEMIC_LEVELS.map(
            (level) => `
            @keyframes lightning-pulse-${level.id} {
              0%, 100% {
                box-shadow: 0 0 15px rgba(${level.theme.glowColor}, 0.6), 
                            0 0 30px rgba(${level.theme.glowColor}, 0.4), 
                            inset 0 0 15px rgba(${level.theme.glowColor}, 0.3);
              }
              50% {
                box-shadow: 0 0 25px rgba(${level.theme.glowColor}, 0.9), 
                            0 0 50px rgba(${level.theme.glowColor}, 0.6), 
                            inset 0 0 25px rgba(${level.theme.glowColor}, 0.5);
              }
            }
            `
          ).join(" ")}
          
          @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
          }
          
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </section>

      {/* Popup modal */}
      <LevelPopup level={selectedLevel} onClose={() => setSelectedLevel(null)} />
    </>
  );
}