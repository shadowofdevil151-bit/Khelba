"use client";

import { getAcademicLevelProgress, getAcademicLevelIconPath } from "../lib/academicLevel";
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
            style={{ width: "1.35em", height: "1.35em", verticalAlign: "-0.2em" }}
        >
            <img src={getAcademicLevelIconPath(progress.level)} alt="" className="h-full w-full object-contain" />
        </span>
    );
}
