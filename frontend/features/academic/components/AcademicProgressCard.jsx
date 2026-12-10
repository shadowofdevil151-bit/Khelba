"use client";

import { getAcademicLevelProgress, getAcademicLevelIconPath, getAcademicLevelGlowColor } from "../lib/academicLevel";
import { useAcademicLevelConfig } from "../hooks/useAcademicLevelConfig";

const levelNames = {
    ROOKIE: "Rookie",
    VIPER: "Viper",
    WOLF: "Wolf",
    DRAGON: "Dragon",
    IMMORTAL: "Immortal"
};

export default function AcademicProgressCard({ user }) {
    const { thresholds, loading, error } = useAcademicLevelConfig();
    const progress = getAcademicLevelProgress(user, thresholds);
    const isMaxLevel = progress.level === "IMMORTAL";
    const displayedNextLevel = progress.nextLevel || progress.level;
    const hasNextThreshold = isMaxLevel || progress.nextThreshold !== null;
    const percentage = isMaxLevel ? 100 : hasNextThreshold ? progress.percentage : 0;
    const nextLabel = isMaxLevel
        ? "MAX LEVEL ACHIEVED"
        : loading
            ? "Loading level progress…"
            : error || !hasNextThreshold
                ? "Progress unavailable"
                : `${progress.completed}/${progress.nextThreshold} Chapters to ${levelNames[progress.nextLevel]}`;

    return (
        <section className={`academic-level-card relative isolate overflow-hidden rounded-2xl border bg-[#191c23] p-4 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-5 ${isMaxLevel ? "academic-level-card-max border-amber-200/30" : "border-white/10"}`}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_90%_10%,rgba(56,189,248,.12),transparent_48%),linear-gradient(120deg,rgba(30,41,59,.4),transparent)]" />
            <div className="grid grid-cols-[5rem_minmax(0,1fr)_5rem] items-center gap-3 sm:gap-5">
                <div
                    className="academic-level-glow h-[80px] w-[80px]"
                    style={{ "--academic-level-glow": getAcademicLevelGlowColor(progress.level) }}
                >
                    <img
                        src={getAcademicLevelIconPath(progress.level)}
                        alt={`${levelNames[progress.level]} academic level`}
                        title={`Current level: ${levelNames[progress.level]}`}
                        className="academic-level-float h-full w-full object-contain"
                    />
                </div>
                <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                        <h2 className="text-base font-bold text-white sm:text-xl">Academic Level</h2>
                        <span className="text-[11px] font-semibold tracking-wide text-sky-200 sm:text-xs">{levelNames[progress.level]}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-white/65 sm:mt-3 sm:text-xs">
                        <span>Chapters completed</span>
                        <span className="font-semibold text-white">{progress.completed}</span>
                    </div>
                    <div
                        className="mt-2 h-3 overflow-hidden rounded-full bg-white/10"
                        role="progressbar"
                        aria-label="Academic level progress"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(percentage)}
                    >
                        <div
                            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-400 transition-[width] duration-700 motion-reduce:transition-none"
                            style={{ width: `${percentage}%` }}
                        />
                    </div>
                    <p className={`mt-2 text-[11px] font-semibold sm:text-xs ${isMaxLevel ? "text-amber-200" : "text-white/60"}`} aria-live="polite">
                        {nextLabel}
                    </p>
                    {!isMaxLevel && error && <p role="status" className="mt-1 text-[10px] text-amber-200/80 sm:text-[11px]">Level thresholds could not be loaded.</p>}
                </div>
                <div className="flex flex-col items-center gap-1">
                    <div
                        className="academic-level-glow h-[80px] w-[80px]"
                        style={{ "--academic-level-glow": getAcademicLevelGlowColor(displayedNextLevel) }}
                    >
                        <img
                            src={getAcademicLevelIconPath(displayedNextLevel)}
                            alt={isMaxLevel ? `${levelNames[displayedNextLevel]} academic level` : `Next level: ${levelNames[displayedNextLevel]}`}
                            title={isMaxLevel ? levelNames[displayedNextLevel] : `Next level: ${levelNames[displayedNextLevel]}`}
                            className="academic-level-float h-full w-full object-contain"
                        />
                    </div>
                    <span className="text-[9px] font-medium text-white/45 sm:text-[10px]">{isMaxLevel ? "MAX" : "NEXT"}</span>
                </div>
            </div>
        </section>
    );
}
