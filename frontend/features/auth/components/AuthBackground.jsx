"use client";
import { Atom, FlaskConical, Calculator } from "lucide-react";

const SUBJECTS = [
  { icon: Atom, name: "পদার্থবিজ্ঞান", chapters: 12, color: "text-sky-400" },
  { icon: FlaskConical, name: "রসায়ন", chapters: 9, color: "text-emerald-400" },
  { icon: Calculator, name: "গণিত", chapters: 15, color: "text-violet-400" },
];

// ✅ FIX: Hardcoded deterministic particles to guarantee 100% SSR/CSR match
const FIXED_PARTICLES = [
  { id: 0, x: 12.5, y: 23.1, size: 1.2, duration: 18, delay: -2, opacity: 0.3 },
  { id: 1, x: 45.2, y: 15.4, size: 1.8, duration: 22, delay: -5, opacity: 0.5 },
  { id: 2, x: 78.9, y: 42.3, size: 1.1, duration: 16, delay: -8, opacity: 0.4 },
  { id: 3, x: 23.4, y: 67.8, size: 1.5, duration: 25, delay: -1, opacity: 0.6 },
  { id: 4, x: 89.1, y: 81.2, size: 1.3, duration: 19, delay: -12, opacity: 0.3 },
  { id: 5, x: 56.7, y: 34.5, size: 1.9, duration: 21, delay: -3, opacity: 0.5 },
  { id: 6, x: 34.2, y: 89.1, size: 1.4, duration: 17, delay: -7, opacity: 0.4 },
  { id: 7, x: 67.8, y: 12.3, size: 1.6, duration: 23, delay: -9, opacity: 0.6 },
  { id: 8, x: 11.2, y: 45.6, size: 1.2, duration: 20, delay: -4, opacity: 0.3 },
  { id: 9, x: 92.3, y: 56.7, size: 1.7, duration: 18, delay: -6, opacity: 0.5 },
  { id: 10, x: 43.5, y: 78.9, size: 1.3, duration: 24, delay: -10, opacity: 0.4 },
  { id: 11, x: 76.4, y: 21.3, size: 1.5, duration: 19, delay: -2, opacity: 0.6 },
  { id: 12, x: 28.9, y: 33.4, size: 1.1, duration: 22, delay: -11, opacity: 0.3 },
  { id: 13, x: 54.3, y: 65.4, size: 1.8, duration: 17, delay: -5, opacity: 0.5 },
  { id: 14, x: 81.2, y: 11.2, size: 1.4, duration: 21, delay: -8, opacity: 0.4 },
  { id: 15, x: 19.8, y: 88.7, size: 1.6, duration: 25, delay: -1, opacity: 0.6 },
  { id: 16, x: 62.1, y: 44.5, size: 1.2, duration: 18, delay: -3, opacity: 0.3 },
  { id: 17, x: 37.6, y: 22.1, size: 1.9, duration: 23, delay: -7, opacity: 0.5 },
  { id: 18, x: 85.4, y: 73.2, size: 1.3, duration: 20, delay: -9, opacity: 0.4 },
  { id: 19, x: 14.7, y: 55.6, size: 1.5, duration: 19, delay: -4, opacity: 0.6 },
  { id: 20, x: 49.3, y: 18.9, size: 1.1, duration: 24, delay: -12, opacity: 0.3 },
  { id: 21, x: 71.8, y: 61.2, size: 1.7, duration: 17, delay: -6, opacity: 0.5 },
  { id: 22, x: 26.5, y: 39.8, size: 1.4, duration: 22, delay: -10, opacity: 0.4 },
  { id: 23, x: 93.1, y: 27.4, size: 1.6, duration: 21, delay: -2, opacity: 0.6 },
  { id: 24, x: 38.9, y: 84.3, size: 1.2, duration: 18, delay: -5, opacity: 0.3 },
  { id: 25, x: 65.4, y: 51.7, size: 1.8, duration: 25, delay: -8, opacity: 0.5 },
  { id: 26, x: 17.2, y: 14.6, size: 1.3, duration: 19, delay: -11, opacity: 0.4 },
  { id: 27, x: 82.7, y: 92.1, size: 1.5, duration: 23, delay: -3, opacity: 0.6 },
];

export default function AuthBackground({ mode = "login", intensity = 0 }) {
  const accent = mode === "signup"
    ? { primary: "rgba(139, 92, 246,", secondary: "rgba(217, 70, 239,", glow: "violet" }
    : { primary: "rgba(34, 211, 238,", secondary: "rgba(56, 189, 248,", glow: "cyan" };

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[#0a0b10]">
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-[background] duration-700"
        style={{
          background: `
            radial-gradient(ellipse at 50% 25%, ${accent.primary} ${0.12 + intensity * 0.08}), transparent 55%),
            radial-gradient(ellipse at 85% 75%, ${accent.secondary} ${0.05 + intensity * 0.04}), transparent 50%),
            #0a0b10
          `,
        }}
      />

      <div aria-hidden="true" className="absolute inset-0">
        {FIXED_PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute rounded-full bg-white auth-particle"
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              opacity: p.opacity + intensity * 0.15,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              transition: "opacity 600ms",
            }}
          />
        ))}
      </div>

      {SUBJECTS.map((subject, i) => {
        const Icon = subject.icon;
        const positions = [
          { left: "12%", top: "28%" },
          { left: "72%", top: "22%" },
          { left: "42%", top: "68%" },
        ];
        const pos = positions[i];

        return (
          <div
            key={subject.name}
            className={`absolute flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[.03] px-3.5 py-2.5 backdrop-blur-2xl auth-float-${i}`}
            style={{
              left: pos.left,
              top: pos.top,
              opacity: 0.3 + intensity * 0.15,
              filter: "blur(1.5px)",
              transition: "opacity 600ms",
            }}
          >
            <Icon size={15} className={subject.color} />
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold text-white/75">{subject.name}</span>
              <span className="bangla-digits text-[9px] text-white/40">{subject.chapters}টি অধ্যায়</span>
            </div>
          </div>
        );
      })}

      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.025] mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
      />

      <style>{`
        @keyframes authParticleDrift {
          0%, 100% { transform: translate(0, 0); opacity: 0.3; }
          25% { transform: translate(8px, -12px); opacity: 0.6; }
          50% { transform: translate(-6px, -20px); opacity: 0.4; }
          75% { transform: translate(10px, -8px); opacity: 0.5; }
        }
        .auth-particle {
          animation: authParticleDrift linear infinite;
        }
        @keyframes authFloat0 { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(12px, -18px); } }
        @keyframes authFloat1 { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(-15px, -22px); } }
        @keyframes authFloat2 { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(10px, -25px); } }
        .auth-float-0 { animation: authFloat0 22s ease-in-out infinite; }
        .auth-float-1 { animation: authFloat1 26s ease-in-out infinite; }
        .auth-float-2 { animation: authFloat2 30s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .auth-particle, .auth-float-0, .auth-float-1, .auth-float-2 { animation: none !important; }
        }
      `}</style>
    </div>
  );
}