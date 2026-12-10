"use client";

import { LockKeyhole } from "lucide-react";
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
    const currentGlow = getAcademicLevelGlowColor(progress.level);
    const nextGlow = getAcademicLevelGlowColor(displayedNextLevel);
    const milestones = [25, 50, 75];

    return (
        <section
            className={`academic-level-card relative isolate rounded-2xl border bg-[#11141b] p-4 shadow-[0_16px_40px_rgba(0,0,0,.28)] sm:p-5 ${isMaxLevel ? "academic-level-card-max border-amber-200/30" : "border-white/10"}`}
            style={{ "--academic-level-glow": currentGlow }}
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 rounded-2xl opacity-20"
                style={{ background: `radial-gradient(ellipse at 14% 50%, ${currentGlow}, transparent 58%)` }}
            />
            <div className="grid grid-cols-[86px_minmax(0,1fr)_86px] items-center gap-2 sm:gap-5">
                <div className="flex min-w-0 flex-col items-center gap-2">
                    <div
                        role="img"
                        aria-label={`Current level: ${levelNames[progress.level]}`}
                        title={`Current level: ${levelNames[progress.level]}`}
                        className="group relative grid h-[86px] w-[86px] place-items-center rounded-full border-2 bg-white/[.035] transition-transform duration-300 hover:scale-105"
                        style={{ borderColor: currentGlow }}
                    >
                    <img
                        src={getAcademicLevelIconPath(progress.level)}
                        alt={`${levelNames[progress.level]} academic level`}
                            className="academic-level-float academic-level-icon-glow h-[78px] w-[78px] object-contain"
                            style={{ "--academic-level-glow": currentGlow }}
                    />
                    </div>
                    <span className="max-w-full truncate text-center text-[10px] font-semibold text-white/75 sm:text-xs">
                        {levelNames[progress.level]}
                    </span>
                </div>
                <div className="min-w-0">
                    <p className="mb-3 text-center text-[10px] font-semibold tabular-nums text-white/70 sm:text-xs">
                        {isMaxLevel ? `${progress.completed} chapters` : `${progress.completed} / ${targetCount} chapters`}
                    </p>
                    <div
                        className="relative h-3 rounded-full bg-white/10"
                        role="progressbar"
                        aria-label="Academic level progress"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(percentage)}
                        aria-valuetext={`${Math.round(percentage)}%`}
                    >
                        <div
                            className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 motion-reduce:transition-none"
                            style={{
                                width: `${percentage}%`,
                                backgroundImage: `linear-gradient(90deg, ${currentGlow}, ${nextGlow})`
                            }}
                        />
                        {milestones.map((milestone) => (
                            <span
                                key={milestone}
                                title={`${milestone}% progress milestone`}
                                aria-label={`${milestone}% progress milestone`}
                                className={`absolute top-1/2 z-10 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-colors ${percentage >= milestone ? "border-white/80 bg-white shadow-[0_0_8px_rgba(255,255,255,.7)]" : "border-white/55 bg-[#272b34]"}`}
                                style={{ left: `${milestone}%` }}
                            />
                        ))}
                    </div>
                </div>
                <div className="flex min-w-0 flex-col items-center gap-2">
                    <div
                        role="img"
                        aria-label={isMaxLevel ? `${levelNames[displayedNextLevel]} max level` : `Locked next level: ${levelNames[displayedNextLevel]}`}
                        title={isMaxLevel ? levelNames[displayedNextLevel] : `Next level: ${levelNames[displayedNextLevel]}`}
                        className="group relative grid h-[86px] w-[86px] place-items-center rounded-full border border-white/20 bg-white/[.025] transition-transform duration-300 hover:scale-105"
                    >
                        <img
                            src={getAcademicLevelIconPath(displayedNextLevel)}
                            alt=""
                            className="academic-level-float academic-level-icon-glow h-[78px] w-[78px] object-contain opacity-40 grayscale"
                            style={{ "--academic-level-glow": nextGlow }}
                        />
                        {!isMaxLevel && (
                            <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full border border-white/20 bg-[#171a22] text-white/80 shadow-lg">
                                <LockKeyhole size={13} aria-hidden="true" />
                            </span>
                        )}
                    </div>
                    <span className="max-w-full truncate text-center text-[10px] font-semibold text-white/70 sm:text-xs">
                        {levelNames[displayedNextLevel]}
                    </span>
                </div>
            </div>
        </section>
    );
}
