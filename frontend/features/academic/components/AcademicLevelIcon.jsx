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

    return (
        <span
            title={tooltip}
            aria-label={tooltip}
            className={`inline-flex shrink-0 align-baseline ${className}`}
            style={{ width: "25px", height: "25px", verticalAlign: "-0.2em" }}
        >
            <img
                src={getAcademicLevelIconPath(progress.level)}
                alt=""
                className="academic-level-glow h-full w-full object-contain"
                style={{ "--academic-level-glow": getAcademicLevelGlowColor(progress.level) }}
            />
        </span>
    );
}
