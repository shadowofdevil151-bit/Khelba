"use client";
import { useEffect, useRef, useState } from "react";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { Swords, BookOpen, Trophy } from "lucide-react";

const TICKERS = [
  { icon: Swords, key: "battling", label: "battling now", min: 80, max: 200, accent: "rose" },
  { icon: BookOpen, key: "mcq", label: "MCQs today", min: 2800, max: 4500, accent: "cyan", suffix: "+" },
  { icon: Trophy, key: "badge", label: "new badges", min: 1, max: 5, accent: "amber" },
];

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function useCountUp(target, duration = 600) {
  const [display, setDisplay] = useState(target);
  const rafRef = useRef(null);
  const startRef = useRef(target);
  const startTimeRef = useRef(null);

  useEffect(() => {
    startRef.current = display;
    startTimeRef.current = performance.now();

    const animate = (now) => {
      const elapsed = now - startTimeRef.current;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startRef.current + (target - startRef.current) * eased);
      setDisplay(current);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return display;
}

function StatCell({ icon: Icon, value, label, accent, suffix = "", active }) {
  const displayValue = useCountUp(value);
  const accents = {
    rose: "text-rose-300",
    cyan: "text-cyan-300",
    amber: "text-amber-300",
  };

  return (
    <div
      className={`relative flex flex-col items-center justify-center rounded-xl border border-white/10 bg-white/[.02] px-2 py-2.5 transition-all duration-500 sm:px-3 sm:py-3 ${
        active ? "border-white/20 bg-white/[.05]" : ""
      }`}
    >
      <Icon size={14} className={`mb-1 ${accents[accent]} sm:mb-1.5`} strokeWidth={2.2} />
      <span className={`bangla-digits text-lg font-black leading-none tabular-nums text-white sm:text-xl ${active ? "scale-105" : ""} transition-transform duration-300`}>
        {formatBanglaNumber(displayValue)}
        {suffix}
      </span>
      <span className="mt-1 text-[9px] font-medium uppercase tracking-wider text-zinc-500 sm:text-[10px]">
        {label}
      </span>
    </div>
  );
}

export default function StatsTicker() {
  // ✅ FIX: Deterministic initial state (min values) prevents hydration mismatch
  const [values, setValues] = useState(() =>
    TICKERS.reduce((acc, t) => {
      acc[t.key] = t.min;
      return acc;
    }, {})
  );
  const [activeKey, setActiveKey] = useState(null);

  useEffect(() => {
    // Randomize immediately on mount (client-side only)
    setValues((prev) =>
      TICKERS.reduce((acc, t) => {
        acc[t.key] = randomBetween(t.min, t.max);
        return acc;
      }, {})
    );

    const interval = setInterval(() => {
      setValues((prev) => {
        const next = { ...prev };
        const count = Math.random() < 0.5 ? 1 : 2;
        const updatedKeys = [];
        for (let i = 0; i < count; i++) {
          const ticker = TICKERS[Math.floor(Math.random() * TICKERS.length)];
          const current = next[ticker.key];
          const delta = Math.floor(current * (Math.random() * 0.08 - 0.03));
          next[ticker.key] = Math.max(ticker.min, Math.min(ticker.max, current + delta));
          updatedKeys.push(ticker.key);
        }
        setActiveKey(updatedKeys[0]);
        setTimeout(() => setActiveKey(null), 800);
        return next;
      });
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative rounded-2xl border border-white/[.06] bg-white/[.015] p-2 backdrop-blur-sm sm:p-2.5">
      <div className="mb-1.5 flex items-center gap-1.5 px-1 sm:mb-2">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75 motion-reduce:animate-none" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-rose-500" />
        </span>
        <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-rose-300/80 sm:text-[10px]">
          Live
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        {TICKERS.map((t) => (
          <StatCell
            key={t.key}
            icon={t.icon}
            value={values[t.key]}
            label={t.label}
            accent={t.accent}
            suffix={t.suffix || ""}
            active={activeKey === t.key}
          />
        ))}
      </div>
    </div>
  );
}