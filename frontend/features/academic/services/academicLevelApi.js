import { api } from "@/lib/api";
import { ACADEMIC_LEVELS } from "../lib/academicLevel";

let configPromise;
let cachedConfig;

export function getAcademicLevelConfig() {
    if (cachedConfig) return Promise.resolve(cachedConfig);
    if (!configPromise) {
        configPromise = api("/academic/level-config", {}, { cache: true, ttl: 5 * 60 * 1000 })
            .then((response) => {
                const thresholds = response?.data?.thresholds || response?.thresholds;
                const rawValues = ACADEMIC_LEVELS.map((level) => thresholds?.[level]);
                const values = rawValues.map(Number);
                if (
                    !thresholds ||
                    rawValues.some((value) => value === undefined || value === null || value === "") ||
                    values.some((value) => !Number.isFinite(value) || value < 0) ||
                    values.some((value, index) => index > 0 && value < values[index - 1])
                ) {
                    throw new Error("Academic level thresholds are unavailable or invalid.");
                }
                cachedConfig = { thresholds: Object.fromEntries(
                    ACADEMIC_LEVELS.map((level, index) => [level, values[index]])
                ) };
                return cachedConfig;
            })
            .catch((error) => {
                configPromise = null;
                throw error;
            });
    }
    return configPromise;
}
