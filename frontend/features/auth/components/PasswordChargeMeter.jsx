"use client";
import { useMemo } from "react";

function evaluateStrength(password) {
  if (!password) return { score: 0, label: "", color: "", glow: "", textClass: "" };
  let score = 0;
  if (password.length >= 6) score += 20;
  if (password.length >= 10) score += 20;
  if (/[A-Z]/.test(password)) score += 15;
  if (/[0-9]/.test(password)) score += 15;
  if (/[^A-Za-z0-9]/.test(password)) score += 20;
  if (password.length >= 14) score += 10;
  score = Math.min(100, score);

  if (score < 35) {
    return {
      score,
      label: "দুর্বল",
      color: "from-rose-500 to-rose-400",
      glow: "shadow-[0_0_8px_rgba(244,63,94,0.5)]",
      textClass: "text-rose-300",
    };
  }
  if (score < 70) {
    return {
      score,
      label: "মাঝারি",
      color: "from-amber-500 to-orange-400",
      glow: "shadow-[0_0_8px_rgba(245,158,11,0.5)]",
      textClass: "text-amber-300",
    };
  }
  return {
    score,
    label: "শক্তিশালী",
    color: "from-cyan-400 to-sky-300",
    glow: "shadow-[0_0_12px_rgba(34,211,238,0.7)]",
    textClass: "text-cyan-300",
  };
}

export default function PasswordChargeMeter({ password }) {
  const strength = useMemo(() => evaluateStrength(password), [password]);

  if (!password) return null;

  return (
    <div className="mt-2 space-y-1">
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-zinc-500">পাসওয়ার্ড শক্তি</span>
        <span className={`font-semibold ${strength.textClass}`}>{strength.label}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${strength.color} ${strength.glow} transition-all duration-500 ease-out`}
          style={{ width: `${strength.score}%` }}
        />
      </div>
    </div>
  );
}