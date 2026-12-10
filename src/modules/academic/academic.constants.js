export const ACADEMIC_LIMITS = Object.freeze({
    MAX_BATCH_SIZE: 100,
    DEFAULT_PAGE_SIZE: 50,
    MAX_PAGE_SIZE: 600,
    CHAPTER_READ_PAGE_SIZE: 50,
    MAX_CHAPTER_READ_PAGE_SIZE: 100,
    MAX_QUESTION_ID_LENGTH: 24,
    SUBJECT_CODE_MAX_LENGTH: 32
});

export const ACADEMIC_ANSWER_KEYS = Object.freeze(["ক", "খ", "গ", "ঘ"]);

export const ACADEMIC_ELIGIBLE_QUESTION_FILTER = Object.freeze({
    "verification.status": { $ne: "rejected" }
});

// ==========================================
// 🚀 ACADEMIC LEVEL SYSTEM (PvE PROGRESSION)
// ==========================================
export const ACADEMIC_LEVELS = Object.freeze({
    ROOKIE: "ROOKIE",
    VIPER: "VIPER",
    WOLF: "WOLF",
    DRAGON: "DRAGON",
    IMMORTAL: "IMMORTAL"
});

// Fixed thresholds for levels. 
// Note: IMMORTAL is dynamic (80% of total system chapters) and handled in the evaluator.
export const ACADEMIC_LEVEL_THRESHOLDS = Object.freeze({
    [ACADEMIC_LEVELS.VIPER]: 10,
    [ACADEMIC_LEVELS.WOLF]: 50,
    [ACADEMIC_LEVELS.DRAGON]: 100,
});

// Redis Key for caching the total unique chapters in the system
export const ACADEMIC_REDIS_KEYS = Object.freeze({
    TOTAL_SYSTEM_CHAPTERS: "academic:system:total_chapters"
});