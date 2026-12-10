// src/modules/academic/academic.level.js

import { AppLogger } from "../../utils/logger.js";
import {
    ACADEMIC_LEVELS,
    ACADEMIC_LEVEL_THRESHOLDS
} from "./academic.constants.js";
import { getCurriculumTotalChapters } from "../../constants/curriculum.constants.js";

/**
 * Evaluates the academic level based on the completed chapters count 
 * and the user's specific curriculum total.
 */
export const evaluateAcademicLevel = (completedCount, curriculumTotal) => {
    if (!Number.isFinite(completedCount) || completedCount < 0) {
        return ACADEMIC_LEVELS.ROOKIE;
    }

    // 1. Check Immortal threshold (80% of user's specific curriculum)
    if (curriculumTotal > 0) {
        const immortalThreshold = Math.ceil(curriculumTotal * 0.8);
        if (completedCount >= immortalThreshold) {
            return ACADEMIC_LEVELS.IMMORTAL;
        }

        // 2. Check Dragon threshold (60% of user's specific curriculum)
        const dragonThreshold = Math.ceil(curriculumTotal * 0.6);
        if (completedCount >= dragonThreshold) {
            return ACADEMIC_LEVELS.DRAGON;
        }
    }

    // 3. Check fixed thresholds (Wolf -> Viper)
    if (completedCount >= ACADEMIC_LEVEL_THRESHOLDS[ACADEMIC_LEVELS.WOLF]) {
        return ACADEMIC_LEVELS.WOLF;
    }
    if (completedCount >= ACADEMIC_LEVEL_THRESHOLDS[ACADEMIC_LEVELS.VIPER]) {
        return ACADEMIC_LEVELS.VIPER;
    }

    // 4. Default fallback
    return ACADEMIC_LEVELS.ROOKIE;
};

/**
 * Helper to get thresholds for a specific user's curriculum (used by controller).
 */
export const getCurriculumThresholds = (educationLevel, educationStream) => {
    const total = getCurriculumTotalChapters(educationLevel, educationStream);
    return {
        curriculumTotalChapters: total,
        thresholds: {
            ROOKIE: 0,
            VIPER: ACADEMIC_LEVEL_THRESHOLDS[ACADEMIC_LEVELS.VIPER],
            WOLF: ACADEMIC_LEVEL_THRESHOLDS[ACADEMIC_LEVELS.WOLF],
            DRAGON: Math.ceil(total * 0.6),
            IMMORTAL: Math.ceil(total * 0.8)
        }
    };
};