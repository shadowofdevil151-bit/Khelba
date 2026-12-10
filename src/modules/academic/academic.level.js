import { redis } from "../../config/redis.js";
import { AppLogger } from "../../utils/logger.js";
import {
    ACADEMIC_LEVELS,
    ACADEMIC_LEVEL_THRESHOLDS,
    ACADEMIC_REDIS_KEYS
} from "./academic.constants.js";

// Fallback value in case Redis is empty or temporarily unreachable.
// You can adjust this baseline, but it will be overwritten by the actual Redis value.
const DEFAULT_TOTAL_SYSTEM_CHAPTERS = 200;

/**
 * Fetches the total unique chapters available in the system from Redis.
 * This is used to calculate the 80% threshold for the IMMORTAL level.
 */
export const getTotalSystemChapters = async () => {
    try {
        const cached = await redis.get(ACADEMIC_REDIS_KEYS.TOTAL_SYSTEM_CHAPTERS);
        if (cached) {
            const parsed = Number(cached);
            if (Number.isSafeInteger(parsed) && parsed > 0) return parsed;
        }
    } catch (error) {
        AppLogger.warn("Failed to read total system chapters from Redis", {
            component: "academic-level",
            error: error.message
        });
    }
    return DEFAULT_TOTAL_SYSTEM_CHAPTERS;
};

/**
 * Helper to manually update the total system chapters in Redis.
 * (You can call this from an admin endpoint or run it via a script when adding new content).
 */
export const setTotalSystemChapters = async (count) => {
    if (!Number.isSafeInteger(count) || count <= 0) {
        throw new Error("Total system chapters must be a positive integer.");
    }
    await redis.set(ACADEMIC_REDIS_KEYS.TOTAL_SYSTEM_CHAPTERS, String(count));
    return count;
};

/**
 * Evaluates the academic level based on the completed chapters count.
 * Pure function, extremely fast, zero database pressure.
 * 
 * @param {number} completedCount 
 * @param {number} totalSystemChapters 
 * @returns {string} The evaluated academic level
 */
export const evaluateAcademicLevel = (completedCount, totalSystemChapters) => {
    if (!Number.isFinite(completedCount) || completedCount < 0) {
        return ACADEMIC_LEVELS.ROOKIE;
    }

    // 1. Check Immortal threshold (80% of total system chapters)
    if (totalSystemChapters > 0) {
        const immortalThreshold = Math.ceil(totalSystemChapters * 0.8);
        if (completedCount >= immortalThreshold) {
            return ACADEMIC_LEVELS.IMMORTAL;
        }
    }

    // 2. Check fixed thresholds (Dragon -> Wolf -> Viper)
    if (completedCount >= ACADEMIC_LEVEL_THRESHOLDS[ACADEMIC_LEVELS.DRAGON]) {
        return ACADEMIC_LEVELS.DRAGON;
    }
    if (completedCount >= ACADEMIC_LEVEL_THRESHOLDS[ACADEMIC_LEVELS.WOLF]) {
        return ACADEMIC_LEVELS.WOLF;
    }
    if (completedCount >= ACADEMIC_LEVEL_THRESHOLDS[ACADEMIC_LEVELS.VIPER]) {
        return ACADEMIC_LEVELS.VIPER;
    }

    // 3. Default fallback
    return ACADEMIC_LEVELS.ROOKIE;
};