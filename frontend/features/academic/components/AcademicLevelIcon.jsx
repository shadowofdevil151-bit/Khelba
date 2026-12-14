// features/academic/components/AcademicLevelIcon.jsx
"use client";
import { getAcademicLevelProgress, getAcademicLevelIconPath, getAcademicLevelGlowColor } from "../lib/academicLevel";
import { useAcademicLevelConfig } from "../hooks/useAcademicLevelConfig";

export default function AcademicLevelIcon({ user, className = "" }) {
    const { thresholds } = useAcademicLevelConfig();
    const progress = getAcademicLevelProgress(user, thresholds);
    const configuredThreshold = Number(thresholds?.[progress.level]);
    const nextThreshold = progress.nextThreshold
        ?? (Number.isFinite(configuredThreshold) ? configuredThreshold : null)
        ?? progress.completed;
    const tooltip = `Level: ${progress.level} (${progress.completed}/${nextThreshold} Chapters)`;

    // 🎯 Level-specific modifier class for CSS targeting
    const levelClass = `academic-level--${progress.level.toLowerCase()}`;

    return (
        <span
            title={tooltip}
            aria-label={tooltip}
            className={`academic-level-icon ${levelClass} inline-flex shrink-0 align-baseline ${className}`}
            style={{
                width: "28px",
                height: "28px",
                verticalAlign: "-0.25em",
                // Keep legacy CSS var for backward compatibility
                "--academic-level-glow": getAcademicLevelGlowColor(progress.level),
                // Per-level theme colors used by the new animations
                "--level-color": getAcademicLevelGlowColor(progress.level),
            }}
        >
            <img
                src={getAcademicLevelIconPath(progress.level)}
                alt=" "
                className="academic-level-icon__img h-full w-full object-contain"
                draggable="false"
            />
        </span>
    );
}