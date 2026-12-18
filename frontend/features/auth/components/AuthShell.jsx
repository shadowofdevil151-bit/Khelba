"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import AuthBackground from "./AuthBackground";
import StatsTicker from "./StatsTicker";

export default function AuthShell({ mode, children }) {
  const [intensity, setIntensity] = useState(0);

  useEffect(() => {
    const handleFocus = () => setIntensity(1);
    const handleBlur = () => setIntensity(0);
    window.addEventListener("auth-input-focus", handleFocus);
    window.addEventListener("auth-input-blur", handleBlur);
    return () => {
      window.removeEventListener("auth-input-focus", handleFocus);
      window.removeEventListener("auth-input-blur", handleBlur);
    };
  }, []);

  return (
    <main className="relative min-h-[100dvh] overflow-hidden">
      <AuthBackground mode={mode} intensity={intensity} />

      {/* Content layer */}
      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        {/* Top brand bar */}
        <header className="flex items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl">
              <Image
                src="/logo.webp"
                alt=""
                aria-hidden="true"
                width={780}
                height={756}
                sizes="48px"
                className="absolute left-1/2 top-1/2 h-[180%] w-[180%] max-w-none -translate-x-1/2 -translate-y-1/2 object-cover"
              />
            </span>
            <span className="font-serif text-lg tracking-tight text-white">Khelba</span>
          </Link>

          {/* Mode toggle — English text */}
          <div className="flex items-center rounded-full border border-white/10 bg-white/[.04] p-1 backdrop-blur-xl">
            <Link
              href="/login"
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-all sm:text-sm ${
                mode === "login"
                  ? "bg-white/10 text-white shadow-[0_0_14px_rgba(255,255,255,0.12)]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Login
            </Link>
            <Link
              href="/register"
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-all sm:text-sm ${
                mode === "signup"
                  ? "bg-white/10 text-white shadow-[0_0_14px_rgba(255,255,255,0.12)]"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Signup
            </Link>
          </div>
        </header>

        {/* Main content - bottom sheet on mobile, centered on desktop */}
        <div className="flex flex-1 flex-col justify-end sm:items-center sm:justify-center sm:px-4">
          <div className="w-full sm:max-w-md">
            {/* Glassmorphic card */}
            <div className="rounded-t-3xl border border-white/10 border-b-0 bg-[#14161b]/80 p-6 shadow-[0_-20px_60px_rgba(0,0,0,0.5)] backdrop-blur-2xl sm:rounded-3xl sm:border-b sm:p-8">
              {children}
            </div>

            {/* Stats ticker below the card */}
            <div className="mt-4 px-2 pb-6 sm:pb-0">
              <StatsTicker />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}