"use client";

import { getAcademicLevelProgress, getAcademicLevelIconPath } from "../lib/academicLevel";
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
            <div className="min-w-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                    <h2 className="text-lg font-bold text-white sm:text-xl">Academic Level</h2>
                    <span className="text-xs font-semibold tracking-wide text-sky-200">{levelNames[progress.level]}</span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 text-xs text-white/65">
                    <span>Chapters completed</span>
                    <span className="font-semibold text-white">{progress.completed}</span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                    <div
                        className="h-3 min-w-0 flex-1 overflow-hidden rounded-full bg-white/10"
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
                    <img
                        src={getAcademicLevelIconPath(displayedNextLevel)}
                        alt={isMaxLevel ? `${levelNames[displayedNextLevel]} academic level` : `Next level: ${levelNames[displayedNextLevel]}`}
                        title={isMaxLevel ? levelNames[displayedNextLevel] : `Next level: ${levelNames[displayedNextLevel]}`}
                        className="academic-level-float h-10 w-10 shrink-0 object-contain sm:h-12 sm:w-12"
                    />
                </div>
                <p className={`mt-2 text-xs font-semibold ${isMaxLevel ? "text-amber-200" : "text-white/60"}`} aria-live="polite">
                    {nextLabel}
                </p>
                {!isMaxLevel && error && <p role="status" className="mt-1 text-[11px] text-amber-200/80">Level thresholds could not be loaded.</p>}
            </div>
        </section>
    );
}
