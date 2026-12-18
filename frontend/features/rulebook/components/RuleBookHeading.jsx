// features/rulebook/components/RuleBookHeading.jsx
"use client";
import { useEffect, useState } from "react";

export default function RuleBookHeading() {
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    const newParticles = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 5,
      duration: 3 + Math.random() * 4,
      size: 2 + Math.random() * 4,
      opacity: 0.4 + Math.random() * 0.6,
    }));
    setParticles(newParticles);
  }, []);

  return (
    <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-amber-500/20 bg-gradient-to-br from-[#0a0500] via-[#120800] to-[#050200] p-5 sm:p-10 text-center shadow-[0_0_40px_rgba(245,158,11,0.12)]">
      <div className="pointer-events-none absolute inset-0" data-hidden="true">
        <div className="absolute -left-20 top-10 h-48 w-48 sm:h-64 sm:w-64 rounded-full bg-orange-600/20 blur-[100px]" />
        <div className="absolute -right-20 bottom-10 h-48 w-48 sm:h-64 sm:w-64 rounded-full bg-red-600/20 blur-[100px]" />
        <div className="absolute left-1/2 top-1/2 h-64 w-64 sm:h-96 sm:w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-500/10 blur-[120px]" />
      </div>
      
      <div className="pointer-events-none absolute inset-0 overflow-hidden" data-hidden="true">
        <div
          className="absolute left-1/2 top-1/2 h-[250%] w-[250%] -translate-x-1/2 -translate-y-1/2 opacity-60"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, rgba(245,158,11,0.15) 10deg, transparent 20deg, rgba(249,115,22,0.12) 30deg, transparent 40deg, rgba(251,146,60,0.15) 50deg, transparent 60deg, rgba(239,68,68,0.1) 70deg, transparent 80deg)",
            animation: "rulebook-spin 25s linear infinite",
          }}
        />
      </div>
      
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[80%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-amber-500/10"
        style={{ animation: "rulebook-spin 60s linear infinite reverse" }}
        data-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[60%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-400/5"
        style={{ animation: "rulebook-spin 40s linear infinite" }}
        data-hidden="true"
      />
      
      {particles.map((p) => (
        <div
          key={p.id}
          className="pointer-events-none absolute bottom-0 rounded-full bg-orange-400 blur-[1px]"
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            opacity: p.opacity,
            animation: `rulebook-fireFloat ${p.duration}s ease-in-out ${p.delay}s infinite`,
            boxShadow: `0 0 ${p.size * 2}px rgba(251, 146, 60, 0.8)`,
          }}
          data-hidden="true"
        />
      ))}
      
      <div className="relative z-10 flex flex-col items-center">
        <div className="relative mb-4 h-28 w-28 sm:mb-6 sm:h-40 sm:w-40" data-hidden="true">
          <div className="absolute inset-0 rounded-full bg-amber-500/30 blur-3xl animate-pulse" />
          <img
            src="/images/rulebook/flaming-book.png"
            alt="Flaming RuleBook"
            className="relative h-full w-full object-contain drop-shadow-[0_0_30px_rgba(245,158,11,0.5)] sm:drop-shadow-[0_0_40px_rgba(245,158,11,0.6)]"
            style={{ animation: "rulebook-bookFloat 4s ease-in-out infinite" }}
          />
        </div>
        
        <h1 className="relative text-3xl font-black tracking-tight sm:text-5xl font-serif">
          <span
            className="bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-600 bg-clip-text text-transparent"
            style={{
              filter: "drop-shadow(0 0 10px rgba(245, 158, 11, 0.5))",
              animation: "rulebook-titlePulse 3s ease-in-out infinite",
            }}
          >
            RuleBook
          </span>
        </h1>
        
        <p className="relative mt-2 max-w-md text-[10px] sm:text-xs font-medium tracking-[0.2em] uppercase text-amber-200/60 sm:mt-4">
          The Laws of the Arena & The Path of Knowledge
        </p>
        
        <div className="mt-3 flex items-center gap-3 sm:mt-4">
          <div className="h-px w-12 sm:w-16 bg-gradient-to-r from-transparent to-amber-500/50" />
          <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 rotate-45 bg-amber-500/80 shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
          <div className="h-px w-12 sm:w-16 bg-gradient-to-l from-transparent to-amber-500/50" />
        </div>
      </div>
    </section>
  );
}