// features/dashboard/components/RuleBookButton.jsx
"use client";
import Link from "next/link";

export default function RuleBookButton() {
    return (
        <Link
            href="/rulebook"
            className="group relative flex w-full items-center justify-center overflow-hidden rounded-xl border-2 border-amber-600/40 bg-gradient-to-br from-[#1a0800] via-[#0d0400] to-[#1a0800] px-4 h-11 transition-all duration-300 hover:border-amber-500/70 hover:shadow-[0_0_30px_rgba(245,158,11,0.3),inset_0_0_20px_rgba(245,158,11,0.1)] active:scale-[0.98]"
        >
            {/* 🔥 Animated floating embers (Bubbles - KEPT) */}
            <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-1 w-1 -translate-y-1/2 rounded-full bg-amber-400 opacity-0 shadow-[0_0_6px_rgba(251,191,36,0.9)] animate-[rulebook-ember-1_3s_ease-in-out_infinite]" />
            <span aria-hidden="true" className="pointer-events-none absolute left-8 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-orange-400 opacity-0 shadow-[0_0_8px_rgba(249,115,22,0.9)] animate-[rulebook-ember-2_3.5s_ease-in-out_infinite_0.5s]" />
            <span aria-hidden="true" className="pointer-events-none absolute right-6 top-1/2 h-1 w-1 -translate-y-1/2 rounded-full bg-amber-300 opacity-0 shadow-[0_0_6px_rgba(252,211,77,0.9)] animate-[rulebook-ember-3_2.8s_ease-in-out_infinite_1s]" />

            {/* Corner rune accents with pulse (KEPT) */}
            <div className="pointer-events-none absolute left-2 top-2 h-3 w-3 border-l-2 border-t-2 border-amber-500/60 transition-all duration-300 group-hover:border-amber-400 group-hover:shadow-[0_0_8px_rgba(245,158,11,0.8)] animate-[rulebook-corner-pulse_2.5s_ease-in-out_infinite]" />
            <div className="pointer-events-none absolute right-2 top-2 h-3 w-3 border-r-2 border-t-2 border-amber-500/60 transition-all duration-300 group-hover:border-amber-400 group-hover:shadow-[0_0_8px_rgba(245,158,11,0.8)] animate-[rulebook-corner-pulse_2.5s_ease-in-out_infinite_0.3s]" />
            <div className="pointer-events-none absolute left-2 bottom-2 h-3 w-3 border-l-2 border-b-2 border-amber-500/60 transition-all duration-300 group-hover:border-amber-400 group-hover:shadow-[0_0_8px_rgba(245,158,11,0.8)] animate-[rulebook-corner-pulse_2.5s_ease-in-out_infinite_0.6s]" />
            <div className="pointer-events-none absolute right-2 bottom-2 h-3 w-3 border-r-2 border-b-2 border-amber-500/60 transition-all duration-300 group-hover:border-amber-400 group-hover:shadow-[0_0_8px_rgba(245,158,11,0.8)] animate-[rulebook-corner-pulse_2.5s_ease-in-out_infinite_0.9s]" />

            {/* Pulsing ember on the left (KEPT) */}
            <span className="relative mr-3 flex h-3 w-3 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500/60 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-gradient-to-br from-amber-400 to-red-600 shadow-[0_0_12px_rgba(245,158,11,0.9)] animate-[rulebook-core-pulse_1.8s_ease-in-out_infinite]" />
            </span>

            {/* Mythical text with flicker (KEPT) */}
            <span className="relative z-10 flex items-center gap-2 font-serif tracking-[0.25em] uppercase text-[12px] font-bold text-amber-200/90 transition-colors duration-300 group-hover:text-amber-100">
                <span className="text-base drop-shadow-[0_0_8px_rgba(245,158,11,0.7)] animate-[rulebook-scroll-wiggle_2.2s_ease-in-out_infinite]">📜</span>
                <span className="drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]">Open the RuleBook</span>
            </span>

            {/* Removed: 🔥 Animated flame wave (shimmer sweep / lightrays) */}
            {/* Removed: Dangerous shimmer on hover */}

            <style>{`
        @keyframes rulebook-ember-1 {
          0% { opacity: 0; transform: translate(-50%, 0) scale(0.5); }
          20% { opacity: 1; }
          100% { opacity: 0; transform: translate(-50%, -30px) scale(1.3); }
        }
        @keyframes rulebook-ember-2 {
          0% { opacity: 0; transform: translate(-50%, 0) scale(0.5); }
          25% { opacity: 1; }
          100% { opacity: 0; transform: translate(-50%, -40px) scale(1.4); }
        }
        @keyframes rulebook-ember-3 {
          0% { opacity: 0; transform: translate(-50%, 0) scale(0.5); }
          20% { opacity: 1; }
          100% { opacity: 0; transform: translate(-50%, -28px) scale(1.2); }
        }
        @keyframes rulebook-corner-pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        @keyframes rulebook-core-pulse {
          0%, 100% { transform: scale(1); box-shadow: 0 0 12px rgba(245,158,11,0.9); }
          50% { transform: scale(1.15); box-shadow: 0 0 18px rgba(245,158,11,1); }
        }
        @keyframes rulebook-scroll-wiggle {
          0%, 100% { transform: rotate(-4deg); }
          50% { transform: rotate(4deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .group span[aria-hidden="true"],
          .group div[aria-hidden="true"] {
            animation: none !important;
          }
        }
      `}</style>
        </Link>
    );
}