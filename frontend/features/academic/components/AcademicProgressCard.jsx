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
    const { thresholds } = useAcademicLevelConfig();
    const progress = getAcademicLevelProgress(user, thresholds);
    const isMaxLevel = progress.level === "IMMORTAL";
    const displayedNextLevel = progress.nextLevel || progress.level;
    const percentage = isMaxLevel ? 100 : progress.nextThreshold !== null ? progress.percentage : 0;
    const targetCount = isMaxLevel ? progress.completed : progress.nextThreshold ?? "—";

    return (
        <section className={`academic-level-card relative isolate rounded-2xl border bg-[#191c23] p-4 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:p-5 ${isMaxLevel ? "academic-level-card-max border-amber-200/30" : "border-white/10"}`}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 rounded-2xl bg-[radial-gradient(ellipse_at_90%_10%,rgba(56,189,248,.12),transparent_48%),linear-gradient(120deg,rgba(30,41,59,.4),transparent)]" />
            <div className="grid grid-cols-[78px_minmax(0,1fr)_78px] items-center gap-3 sm:gap-5">
                <div className="flex flex-col items-center gap-1">
                    <img
                        src={getAcademicLevelIconPath(progress.level)}
                        alt={`${levelNames[progress.level]} academic level`}
                        title={`Current level: ${levelNames[progress.level]}`}
                        className="academic-level-float academic-level-icon-glow h-[78px] w-[78px] object-contain"
                        style={{ "--academic-level-glow": getAcademicLevelGlowColor(progress.level) }}
                    />
                    <span className="max-w-full truncate text-center text-[10px] font-semibold text-white/75 sm:text-xs">
                        {levelNames[progress.level]}
                    </span>
                </div>
                <div className="min-w-0">
                    <p className="mb-2 text-center text-[10px] font-semibold tabular-nums text-white/70 sm:text-xs">
                        {isMaxLevel ? "MAX LEVEL" : `${progress.completed} / ${targetCount} chapters`}
                    </p>
                    <div
                        className="h-3 overflow-hidden rounded-full bg-white/10"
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
                </div>
                <div className="flex flex-col items-center gap-1">
                    <img
                        src={getAcademicLevelIconPath(displayedNextLevel)}
                        alt={isMaxLevel ? `${levelNames[displayedNextLevel]} academic level` : `Next level: ${levelNames[displayedNextLevel]}`}
                        title={isMaxLevel ? levelNames[displayedNextLevel] : `Next level: ${levelNames[displayedNextLevel]}`}
                        className="academic-level-float academic-level-icon-glow h-[78px] w-[78px] object-contain"
                        style={{ "--academic-level-glow": getAcademicLevelGlowColor(displayedNextLevel) }}
                    />
                    <span className="max-w-full truncate text-center text-[10px] font-semibold text-white/75 sm:text-xs">
                        {levelNames[displayedNextLevel]}
                    </span>
                </div>
            </div>
        </section>
    );
}
