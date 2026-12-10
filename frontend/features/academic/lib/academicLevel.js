export const ACADEMIC_LEVELS = ["ROOKIE", "VIPER", "WOLF", "DRAGON", "IMMORTAL"];

const ACADEMIC_LEVEL_GLOW_COLORS = {
    ROOKIE: "rgba(203, 213, 225, 0.82)",
    VIPER: "rgba(239, 68, 68, 0.82)",
    WOLF: "rgba(245, 158, 11, 0.82)",
    DRAGON: "rgba(56, 189, 248, 0.82)",
    IMMORTAL: "rgba(192, 132, 252, 0.82)"
};

export function getAcademicLevelGlowColor(level) {
    return ACADEMIC_LEVEL_GLOW_COLORS[level] || ACADEMIC_LEVEL_GLOW_COLORS.ROOKIE;
}

export function syncAcademicProgress(setUser, academicProgress) {
    const completedChaptersCount = Number(academicProgress?.completedChaptersCount);
    if (
        !ACADEMIC_LEVELS.includes(academicProgress?.academicLevel)
        || !Number.isSafeInteger(completedChaptersCount)
        || completedChaptersCount < 0
    ) return;

    setUser((user) => user
        ? { ...user, academicLevel: academicProgress.academicLevel, completedChaptersCount }
        : user);
}

export function getAcademicLevelProgress(user, thresholds) {
    const level = ACADEMIC_LEVELS.includes(user?.academicLevel) ? user.academicLevel : "ROOKIE";
    const rawCompleted = Number(user?.completedChaptersCount);
    const completed = Number.isFinite(rawCompleted) ? Math.max(0, Math.floor(rawCompleted)) : 0;
    const levelIndex = ACADEMIC_LEVELS.indexOf(level);
    const nextLevel = ACADEMIC_LEVELS[levelIndex + 1] || null;
    const currentThreshold = Number(thresholds?.[level]);
    const nextThreshold = nextLevel ? Number(thresholds?.[nextLevel]) : null;
    const validCurrentThreshold = Number.isFinite(currentThreshold) ? currentThreshold : 0;
    const validNextThreshold = Number.isFinite(nextThreshold) ? nextThreshold : null;
    const span = validNextThreshold === null ? 0 : validNextThreshold - validCurrentThreshold;
    const percentage = !nextLevel
        ? 100
        : span > 0
            ? Math.min(100, Math.max(0, ((completed - validCurrentThreshold) / span) * 100))
            : 0;

    return {
        level,
        nextLevel,
        completed,
        currentThreshold: validCurrentThreshold,
        nextThreshold: validNextThreshold,
        percentage
    };
}

export function getAcademicLevelIconPath(level) {
    const normalized = ACADEMIC_LEVELS.includes(level) ? level.toLowerCase() : "rookie";
    return `/academic-level-acatars/${normalized}.webp`;
}
