"use client";

import { getAcademicLevelProgress, getAcademicLevelIconPath } from "../lib/academicLevel";
import { useAcademicLevelConfig } from "../hooks/useAcademicLevelConfig";

export default function AcademicLevelIcon({ user, className = "" }) {
    const { thresholds } = useAcademicLevelConfig();
    if (!user?.academicLevel) return null;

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
            style={{ width: "1em", height: "1em", verticalAlign: "-0.15em" }}
        >
            <img src={getAcademicLevelIconPath(progress.level)} alt="" className="h-full w-full object-contain" />
        </span>
    );
}
