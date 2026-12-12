import { User } from "../../models/user.model.js";
import { AcademicSubjectReport } from "../../models/academicSubjectReport.model.js";
import { evaluateAcademicLevel } from "./academic.level.js";
import { getCurriculumTotalChapters } from "./curriculum.constants.js"; // <-- FIXED PATH
import { AppLogger } from "../../utils/logger.js";
import { CacheService } from "../../services/cache.service.js";
import { CACHE_KEYS } from "../../constants/cache.constants.js";

/**
 * Checks if a specific chapter is 100% completed based on the AcademicSubjectReport.
 * A chapter is fully complete when:
 * 1. All MCQs (if any exist for this chapter) are in the right_pool.
 * 2. All unique CQs (if any exist for this chapter) are in the completed_unique_cqs_pool.
 */
export const isChapterFullyCompleted = (report, chapter) => {
    const mcqChapter = report?.mcq?.chapters?.find(c => c.chapter === chapter);
    const cqChapter = report?.cq?.chapters?.find(c => c.chapter === chapter);
    const hasMcq = mcqChapter && mcqChapter.total_questions > 0;
    const hasCq = cqChapter && cqChapter.total_unique_cqs > 0;

    // If the chapter doesn't exist in the report or has no questions, it's not "completable"
    if (!hasMcq && !hasCq) return false;

    const mcqComplete = !hasMcq || (mcqChapter.right_pool?.length || 0) >= mcqChapter.total_questions;
    const cqComplete = !hasCq || (cqChapter.completed_unique_cqs_pool?.length || 0) >= cqChapter.total_unique_cqs;

    return mcqComplete && cqComplete;
};

/**
 * Evaluates the state transition of a chapter and updates the user's academic level/count.
 * This is designed to be called AFTER a mutation (submit, markDone, reset) has occurred.
 * 
 * @param {string} userId 
 * @param {string} subjectCode 
 * @param {number} chapter 
 * @param {boolean} wasCompleteBefore - The completion state of the chapter BEFORE the mutation
 */
export const trackChapterTransition = async (userId, subjectCode, chapter, wasCompleteBefore) => {
    try {
        // 1. Fetch the report to get the CURRENT (post-mutation) state
        const report = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode },
            { "mcq.chapters": 1, "cq.chapters": 1 }
        ).lean();
        if (!report) return;

        const isCompleteNow = isChapterFullyCompleted(report, chapter);

        // 2. Calculate the delta based on the state transition
        let delta = 0;
        if (!wasCompleteBefore && isCompleteNow) {
            delta = 1;
        } else if (wasCompleteBefore && !isCompleteNow) {
            delta = -1;
        }

        // 3. Update User's completedChaptersCount and academicLevel
        const user = await User.findById(userId).select("completedChaptersCount academicLevel profile.education_level profile.education_stream");
        if (!user) return null;

        const currentCount = Number.isSafeInteger(user.completedChaptersCount)
            ? Math.max(0, user.completedChaptersCount)
            : 0;
        const newCount = Math.max(0, currentCount + delta);

        // 🚀 FIX: Get the total chapters specifically for this user's curriculum from hardcoded constants
        const curriculumTotal = getCurriculumTotalChapters(
            user.profile?.education_level,
            user.profile?.education_stream
        );
        const newLevel = evaluateAcademicLevel(newCount, curriculumTotal);

        // Only write to the database if something actually changed
        if (newCount !== user.completedChaptersCount || newLevel !== user.academicLevel) {
            await User.updateOne(
                { _id: userId },
                {
                    $set: {
                        completedChaptersCount: newCount,
                        academicLevel: newLevel
                    }
                }
            );

            // 🚀 INVALIDATION: Wipe cached profiles so the new level reflects instantly everywhere
            const safeDel = async (k) => { try { await CacheService.del(k); } catch { } };
            await safeDel(CACHE_KEYS.USER_PROFILE(userId));
            await safeDel(CACHE_KEYS.AUTH_USER(userId));

            AppLogger.info("Academic level progression updated", {
                userId,
                subjectCode,
                chapter,
                delta,
                newCount,
                newLevel,
                curriculumTotal
            });
        }

        return { academicLevel: newLevel, completedChaptersCount: newCount };
    } catch (error) {
        AppLogger.error("Failed to track academic chapter transition", error, {
            component: "academic-progress",
            userId,
            subjectCode,
            chapter
        });
        return null;
    }
};