import mongoose from "mongoose";
import crypto from "crypto";
import { ApiError } from "../../utils/ApiError.js";
import { AcademicSubjectReport } from "../../models/academicSubjectReport.model.js";
import { Mcq } from "../../models/mcq.model.js";
import { Cq } from "../../models/cq.model.js";
import { ACADEMIC_ELIGIBLE_QUESTION_FILTER } from "./academic.constants.js";
import { StreakService } from "../../services/streak.service.js";
import { CacheService } from "../../services/cache.service.js";
import { CACHE_KEYS, CACHE_TTL } from "../../constants/cache.constants.js";
import { trackChapterTransition, isChapterFullyCompleted } from "./academic.progress.js";

const UNCLASSIFIED_TOPIC_ID = "unclassified";
const UNCLASSIFIED_TOPIC_NAME = "Unclassified";

const questionProjection = [
    "_id", "board", "college", "year", "question_number", "context", "question",
    "options", "sub_statements", "sub_question", "has_image", "image",
    "subject_code", "chapter", "explanation"
].join(" ");

const questionProjectionObject = Object.fromEntries(
    questionProjection.split(" ").map((field) => [field, 1])
);

const cqQuestionProjection = [
    "_id", "board", "college", "year", "question_number", "context",
    "questions", "has_image", "image", "subject_code", "chapter",
    "answers", "unique", "most_frequent", "practice_priority",
    "practice_pattern_id", "practice_pattern_label",
    "frequency_rank", "frequency_count"
].join(" ");

const roundPercent = (value) => Math.round(value * 100) / 100;
const safeDel = async (k) => { try { await CacheService.del(k); } catch { } };
const getScopeHash = (subjectCode) => crypto.createHash("sha256").update(subjectCode).digest("hex").slice(0, 16);

export const academicSummaryStats = (summary = {}) => {
    const totalQuestions = summary.total_questions || 0;
    const completedQuestions = summary.completed_questions || 0;
    const totalRightAnswer = summary.total_right_answer || 0;
    const totalWrongAnswer = summary.total_wrong_answer || 0;
    const totalAttempts = totalRightAnswer + totalWrongAnswer;
    return {
        total_questions: totalQuestions,
        completed_questions: completedQuestions,
        total_right_answer: totalRightAnswer,
        total_wrong_answer: totalWrongAnswer,
        total_attempts: totalAttempts,
        completion_percentage: totalQuestions
            ? roundPercent(Math.min(completedQuestions, totalQuestions) / totalQuestions * 100)
            : 0,
        accuracy: totalAttempts ? roundPercent(totalRightAnswer / totalAttempts * 100) : 0
    };
};

export const academicCqSummary = ({ subjectCodes = [], catalog = [], progress = [] }) => {
    const chaptersBySubject = new Map(
        subjectCodes.map((subjectCode) => [subjectCode, new Map()])
    );
    for (const chapter of catalog) {
        const subjectCode = chapter._id.subject_code;
        if (!chaptersBySubject.has(subjectCode)) chaptersBySubject.set(subjectCode, new Map());
        chaptersBySubject.get(subjectCode).set(chapter._id.chapter, {
            chapter: chapter._id.chapter,
            total_unique_questions: chapter.total_unique_questions,
            completed_unique_questions: 0
        });
    }
    for (const chapterProgress of progress) {
        const subjectCode = chapterProgress._id.subject_code;
        const subjectChapters = chaptersBySubject.get(subjectCode);
        const chapter = subjectChapters?.get(chapterProgress._id.chapter);
        if (chapter) {
            chapter.completed_unique_questions = Math.min(
                chapter.total_unique_questions,
                chapterProgress.completed_unique_questions
            );
        }
    }
    const subjects = [...chaptersBySubject.entries()].map(([subjectCode, chapterMap]) => {
        const chapters = [...chapterMap.values()]
            .sort((left, right) => left.chapter - right.chapter)
            .map((chapter) => ({
                ...chapter,
                completed: chapter.total_unique_questions > 0
                    && chapter.completed_unique_questions >= chapter.total_unique_questions
            }));
        return {
            subject_code: subjectCode,
            total_unique_questions: chapters.reduce((total, chapter) => total + chapter.total_unique_questions, 0),
            completed_unique_questions: chapters.reduce((total, chapter) => total + chapter.completed_unique_questions, 0),
            completed_chapters_count: chapters.filter((chapter) => chapter.completed).length,
            total_chapters_count: chapters.filter((chapter) => chapter.total_unique_questions > 0).length,
            chapters
        };
    });
    return {
        total_unique_questions: subjects.reduce((total, subject) => total + subject.total_unique_questions, 0),
        completed_unique_questions: subjects.reduce((total, subject) => total + subject.completed_unique_questions, 0),
        completed_chapters_count: subjects.reduce((total, subject) => total + subject.completed_chapters_count, 0),
        total_chapters_count: subjects.reduce((total, subject) => total + subject.total_chapters_count, 0),
        subjects
    };
};

export const chapterStats = (report, totalQuestions) => {
    const right = report?.right_pool?.length || 0;
    const wrong = report?.wrong_pool?.length || 0;
    const totalRightAnswer = report?.total_right_answer || 0;
    const totalWrongAnswer = report?.total_wrong_answer || 0;
    const totalAttempts = totalRightAnswer + totalWrongAnswer;
    return {
        total_questions: totalQuestions,
        completed_questions: right,
        wrong_questions: wrong,
        remaining_questions: Math.max(0, totalQuestions - right),
        completion_percentage: totalQuestions ? roundPercent(right / totalQuestions * 100) : 0,
        total_right_answer: totalRightAnswer,
        total_wrong_answer: totalWrongAnswer,
        total_attempts: totalAttempts,
        accuracy: totalAttempts ? roundPercent(totalRightAnswer / totalAttempts * 100) : 0
    };
};

export const evaluateMcqAnswers = (answers, questionsById) => answers.map(({ question_id, answer }) => {
    const correctAnswer = questionsById.get(question_id)?.answer;
    return {
        question_id,
        selected_answer: answer,
        correct_answer: correctAnswer,
        correct: correctAnswer === answer
    };
});

export const buildMcqAnswerUpdates = ({ userId, subjectCode, chapter, results }) => {
    const filter = {
        user_id: userId,
        subject_code: subjectCode,
        "mcq.chapters.chapter": chapter
    };
    const arrayFilters = [{ "c.chapter": chapter }];
    const correctResults = results.filter((result) => result.correct);
    const incorrectResults = results.filter((result) => !result.correct);
    const updates = [];
    if (correctResults.length) {
        const questionIds = correctResults.map(({ question_id }) => new mongoose.Types.ObjectId(question_id));
        const unsetWrongAnswers = Object.fromEntries(correctResults.map(({ question_id }) => [
            `mcq.chapters.$[c].wrong_answers.${question_id}`,
            ""
        ]));
        updates.push({
            updateOne: {
                filter,
                arrayFilters,
                update: {
                    $addToSet: { "mcq.chapters.$[c].right_pool": { $each: questionIds } },
                    $pull: { "mcq.chapters.$[c].wrong_pool": { $in: questionIds } },
                    $unset: unsetWrongAnswers,
                    $inc: { "mcq.chapters.$[c].total_right_answer": correctResults.length }
                }
            }
        });
    }
    if (incorrectResults.length) {
        const questionIds = incorrectResults.map(({ question_id }) => new mongoose.Types.ObjectId(question_id));
        const wrongAnswers = Object.fromEntries(incorrectResults.map(({ question_id, selected_answer }) => [
            `mcq.chapters.$[c].wrong_answers.${question_id}`,
            selected_answer
        ]));
        updates.push({
            updateOne: {
                filter,
                arrayFilters,
                update: {
                    $addToSet: { "mcq.chapters.$[c].wrong_pool": { $each: questionIds } },
                    $pull: { "mcq.chapters.$[c].right_pool": { $in: questionIds } },
                    $set: wrongAnswers,
                    $inc: { "mcq.chapters.$[c].total_wrong_answer": incorrectResults.length }
                }
            }
        });
    }
    return updates;
};

const buildCqChapterSummary = (cqChapter) => {
    const completedCqsSet = new Set();
    for (const id of (cqChapter.completed_cqs_pool || [])) completedCqsSet.add(id.toString());
    const completedUniqueCqsSet = new Set();
    for (const id of (cqChapter.completed_unique_cqs_pool || [])) completedUniqueCqsSet.add(id.toString());
    const topics = [];
    for (const [topicId, topic] of Object.entries(cqChapter.topics || {})) {
        const completedIds = new Set();
        for (const id of (topic.completed_questions_pool || [])) completedIds.add(id.toString());
        let completedUniqueCount = 0;
        for (const id of (topic.unique_question_ids || [])) {
            if (completedIds.has(id.toString())) completedUniqueCount++;
        }
        topics.push({
            topic_id: topic.topic_id,
            topic_name: topic.topic_name,
            total_questions: topic.total_questions,
            total_unique_questions: topic.total_unique_questions,
            completed_questions_count: completedIds.size,
            completed_unique_questions_count: completedUniqueCount,
            remaining_questions: Math.max(0, topic.total_questions - completedIds.size),
            remaining_unique_questions: Math.max(0, topic.total_unique_questions - completedUniqueCount),
            frequency_rank: topic.frequency_rank,
            frequency_count: topic.frequency_count,
            most_frequent: topic.most_frequent
        });
    }
    topics.sort((a, b) => {
        if (a.frequency_rank !== b.frequency_rank) {
            if (a.frequency_rank === null) return 1;
            if (b.frequency_rank === null) return -1;
            return a.frequency_rank - b.frequency_rank;
        }
        return b.total_questions - a.total_questions;
    });
    return {
        chapter: cqChapter.chapter,
        total_cqs: cqChapter.total_cqs,
        total_unique_cqs: cqChapter.total_unique_cqs,
        completed_cqs_count: completedCqsSet.size,
        completed_unique_cqs_count: completedUniqueCqsSet.size,
        remaining_cqs: Math.max(0, cqChapter.total_cqs - completedCqsSet.size),
        remaining_unique_cqs: Math.max(0, cqChapter.total_unique_cqs - completedUniqueCqsSet.size),
        topics
    };
};

const buildSubjectCatalog = async (subjectCode) => {
    const [mcqTotals, cqTopicTotals] = await Promise.all([
        Mcq.aggregate([
            { $match: { subject_code: subjectCode, ...ACADEMIC_ELIGIBLE_QUESTION_FILTER } },
            { $group: { _id: "$chapter", total_questions: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]),
        Cq.aggregate([
            { $match: { subject_code: subjectCode, ...ACADEMIC_ELIGIBLE_QUESTION_FILTER } },
            {
                $group: {
                    _id: {
                        chapter: "$chapter",
                        topic_id: { $ifNull: ["$practice_pattern_id", UNCLASSIFIED_TOPIC_ID] }
                    },
                    total_questions: { $sum: 1 },
                    // ✅ FIX: Count ALL CQs as unique when the flag is missing/false
                    total_unique_questions: {
                        $sum: {
                            $cond: [
                                {
                                    $or: [
                                        { $eq: ["$unique", true] },
                                        { $eq: [{ $type: "$unique" }, "missing"] },
                                        { $eq: ["$unique", false] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    topic_name: {
                        $first: { $ifNull: ["$practice_pattern_label", UNCLASSIFIED_TOPIC_NAME] }
                    },
                    frequency_rank: { $min: "$frequency_rank" },
                    frequency_count: { $max: "$frequency_count" },
                    most_frequent: {
                        $max: { $cond: [{ $eq: ["$most_frequent", true] }, true, false] }
                    },
                    // ✅ FIX: Push ALL question IDs as unique when flag is missing
                    unique_question_ids: {
                        $push: {
                            $cond: [
                                {
                                    $or: [
                                        { $eq: ["$unique", true] },
                                        { $eq: [{ $type: "$unique" }, "missing"] },
                                        { $eq: ["$unique", false] }
                                    ]
                                },
                                "$_id",
                                "$$REMOVE"
                            ]
                        }
                    }
                }
            },
            { $sort: { "_id.chapter": 1, frequency_rank: 1, total_questions: -1 } }
        ])
    ]);
    const mcqChapters = mcqTotals.map(({ _id: chapter, total_questions }) => ({
        chapter,
        total_questions,
        right_pool: [],
        wrong_pool: [],
        wrong_answers: {},
        total_right_answer: 0,
        total_wrong_answer: 0
    }));
    const cqChapterMap = new Map();
    for (const row of cqTopicTotals) {
        const chapterNumber = row._id.chapter;
        const topicId = row._id.topic_id;
        if (!cqChapterMap.has(chapterNumber)) {
            cqChapterMap.set(chapterNumber, {
                chapter: chapterNumber,
                total_cqs: 0,
                total_unique_cqs: 0,
                unique_cqs_pool: [],
                completed_cqs_pool: [],
                completed_unique_cqs_pool: [],
                topics: {}
            });
        }
        const chapterEntry = cqChapterMap.get(chapterNumber);
        chapterEntry.total_cqs += row.total_questions;
        chapterEntry.total_unique_cqs += row.total_unique_questions;
        const uniqueIds = row.unique_question_ids || [];
        if (uniqueIds.length > 0) {
            chapterEntry.unique_cqs_pool.push(...uniqueIds);
        }
        chapterEntry.topics[topicId] = {
            topic_id: topicId,
            topic_name: row.topic_name || UNCLASSIFIED_TOPIC_NAME,
            total_questions: row.total_questions,
            total_unique_questions: row.total_unique_questions,
            unique_question_ids: uniqueIds,
            frequency_rank: Number.isFinite(row.frequency_rank) ? row.frequency_rank : null,
            frequency_count: Number.isFinite(row.frequency_count) ? row.frequency_count : null,
            most_frequent: row.most_frequent === true,
            completed_questions_pool: []
        };
    }
    const cqChapters = [...cqChapterMap.values()].sort((a, b) => a.chapter - b.chapter);
    return { mcq: { chapters: mcqChapters }, cq: { chapters: cqChapters } };
};

const mergeCatalogWithProgress = (catalog, existing) => {
    const existingMcq = new Map((existing?.mcq?.chapters || []).map((c) => [c.chapter, c]));
    for (const chapter of catalog.mcq.chapters) {
        const previous = existingMcq.get(chapter.chapter);
        if (!previous) continue;
        chapter.right_pool = previous.right_pool || [];
        chapter.wrong_pool = previous.wrong_pool || [];
        chapter.wrong_answers = previous.wrong_answers || {};
        chapter.total_right_answer = previous.total_right_answer || 0;
        chapter.total_wrong_answer = previous.total_wrong_answer || 0;
    }
    const existingCq = new Map((existing?.cq?.chapters || []).map((c) => [c.chapter, c]));
    for (const chapter of catalog.cq.chapters) {
        const previous = existingCq.get(chapter.chapter);
        if (!previous) continue;
        chapter.completed_cqs_pool = previous.completed_cqs_pool || [];
        chapter.completed_unique_cqs_pool = previous.completed_unique_cqs_pool || [];
        for (const [topicId, topic] of Object.entries(chapter.topics)) {
            const previousTopic = previous.topics?.[topicId];
            if (previousTopic) {
                topic.completed_questions_pool = previousTopic.completed_questions_pool || [];
            }
        }
    }
    return catalog;
};

const ensureSubjectReport = async (userId, subjectCode, { asDocument = false, mcqChapter = null, cqChapter = null } = {}) => {
    const filter = { user_id: userId, subject_code: subjectCode };
    if (!asDocument && (mcqChapter != null || cqChapter != null)) {
        const hintFilter = { ...filter };
        const hintProjection = { initialized_at: 1 };
        if (mcqChapter != null) {
            hintFilter["mcq.chapters.chapter"] = mcqChapter;
            hintProjection["mcq.chapters.$"] = 1;
        }
        if (cqChapter != null) {
            hintFilter["cq.chapters.chapter"] = cqChapter;
            hintProjection["cq.chapters.$"] = 1;
        }
        const hintedReport = await AcademicSubjectReport.findOne(hintFilter, hintProjection).lean();
        if (hintedReport?.initialized_at) {
            return {
                ...hintedReport,
                mcq: hintedReport.mcq || { chapters: [] },
                cq: hintedReport.cq || { chapters: [] }
            };
        }
    }
    const findReport = () => {
        const query = AcademicSubjectReport.findOne(filter);
        return asDocument ? query : query.lean();
    };
    const existing = await findReport();
    if (existing?.initialized_at) return existing;
    const catalog = await buildSubjectCatalog(subjectCode);
    if (!catalog.mcq.chapters.length && !catalog.cq.chapters.length) {
        throw new ApiError(404, "No academic questions are available for this subject.");
    }
    if (!existing) {
        try {
            await AcademicSubjectReport.updateOne(
                filter,
                { $setOnInsert: { ...filter, ...catalog, initialized_at: new Date() } },
                { upsert: true }
            );
        } catch (error) {
            if (error?.code !== 11000) throw error;
        }
    } else {
        const merged = mergeCatalogWithProgress(catalog, existing);
        await AcademicSubjectReport.updateOne(filter, {
            $set: { ...merged, initialized_at: new Date() }
        });
    }
    const report = await findReport();
    if (!report) throw new Error("Academic report initialization completed without a document.");
    return report;
};

export const ensureWrongAnswersMap = (mcqChapter) => {
    const wrongAnswers = mcqChapter.wrong_answers;
    if (wrongAnswers && typeof wrongAnswers.set === "function" && typeof wrongAnswers.delete === "function") {
        return wrongAnswers;
    }
    const entries = wrongAnswers instanceof Map
        ? [...wrongAnswers.entries()]
        : Object.entries(wrongAnswers || {});
    mcqChapter.wrong_answers = new Map(entries);
    return mcqChapter.wrong_answers;
};

const findMcqChapter = (report, chapter) =>
    (report?.mcq?.chapters || []).find((entry) => entry.chapter === chapter);

const requireMcqChapter = (report, subjectCode, chapter) => {
    const entry = findMcqChapter(report, chapter);
    if (!entry || !entry.total_questions) {
        throw new ApiError(404, "No practice questions are available for this subject and chapter.");
    }
    return {
        totalQuestions: entry.total_questions,
        chapterReport: entry,
        filter: { subject_code: subjectCode, chapter, ...ACADEMIC_ELIGIBLE_QUESTION_FILTER }
    };
};

const getCqChapterData = (report, chapter) =>
    (report?.cq?.chapters || []).find((entry) => entry.chapter === chapter);

const buildCqQueryFilter = ({ subjectCode, chapter, topicId, unique }) => {
    const filter = {
        subject_code: subjectCode,
        chapter,
        ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
    };
    if (topicId) {
        if (topicId === UNCLASSIFIED_TOPIC_ID) {
            filter.practice_pattern_id = null;
        } else {
            filter.practice_pattern_id = topicId;
        }
    }
    if (unique === true || unique === "true") {
        filter.unique = true;
    }
    return filter;
};

const getPage = async ({ userId, subjectCode, chapter, limit, cursor, pool, randomize = false, excludeIds = [] }) => {
    const report = await ensureSubjectReport(userId, subjectCode, { mcqChapter: chapter });
    const { filter, totalQuestions, chapterReport } = requireMcqChapter(report, subjectCode, chapter);
    const rightPool = chapterReport.right_pool || [];
    const wrongPool = chapterReport.wrong_pool || [];
    const wrongAnswers = chapterReport.wrong_answers || {};
    const selectedPool = pool === "right" ? rightPool : pool === "wrong" ? wrongPool : null;
    const excludedIds = excludeIds.map((id) => new mongoose.Types.ObjectId(id));
    const idFilter = selectedPool ? { $in: selectedPool } : { $nin: rightPool };
    if (randomize && excludedIds.length) {
        if (idFilter.$in) idFilter.$nin = excludedIds;
        else idFilter.$nin = [...rightPool, ...excludedIds];
    }
    if (cursor) idFilter.$gt = new mongoose.Types.ObjectId(cursor);
    const pageLimit = pool === "wrong" && randomize ? wrongPool.length : limit;
    const projection = {
        ...questionProjectionObject,
        ...(pool === "right" || pool === "wrong" ? { answer: 1 } : {})
    };
    let questions;
    if (randomize && !cursor) {
        const sample = (ids, size) => size > 0
            ? Mcq.aggregate([
                { $match: { ...filter, _id: ids } },
                { $sample: { size } },
                { $project: projection }
            ])
            : Promise.resolve([]);
        questions = await sample(idFilter, pageLimit + 1);
        if (excludedIds.length && questions.length < pageLimit + 1) {
            const sampledIds = questions.map(({ _id }) => _id);
            const fallbackIds = pool === "wrong"
                ? { $in: wrongPool, $nin: sampledIds }
                : pool === "right"
                    ? { $in: rightPool, $nin: sampledIds }
                    : { $nin: [...rightPool, ...sampledIds] };
            const fallback = await sample(fallbackIds, pageLimit + 1 - questions.length);
            questions.push(...fallback);
        }
    } else {
        questions = await Mcq.find({ ...filter, _id: idFilter })
            .select(questionProjection + (pool === "right" || pool === "wrong" ? " answer" : ""))
            .sort({ _id: 1 }).limit(pageLimit + 1).lean();
    }
    const hasMore = !randomize && questions.length > pageLimit;
    const page = questions.slice(0, pageLimit).map((question) => {
        const id = question._id.toString();
        return {
            ...question,
            _id: id,
            ...(pool === "wrong" ? {
                selected_answer: wrongAnswers[id] || null,
                correct_answer: question.answer
            } : {})
        };
    });
    return {
        questions: page,
        next_cursor: hasMore ? page.at(-1)?._id || null : null,
        has_more: hasMore,
        progress: chapterStats(chapterReport, totalQuestions)
    };
};

const getAllQuestions = async ({ subjectCode, chapter, limit, cursor }) => {
    const filter = { subject_code: subjectCode, chapter, ...ACADEMIC_ELIGIBLE_QUESTION_FILTER };
    const query = cursor
        ? { ...filter, _id: { $gt: new mongoose.Types.ObjectId(cursor) } }
        : filter;
    const questions = await Mcq.find(query)
        .select(`${questionProjection} answer`)
        .sort({ _id: 1 })
        .limit(limit + 1)
        .lean();
    if (!cursor && questions.length === 0) {
        throw new ApiError(404, "No practice questions are available for this subject and chapter.");
    }
    const hasMore = questions.length > limit;
    const page = questions.slice(0, limit);
    return {
        questions: page.map((question) => ({ ...question, _id: question._id.toString() })),
        has_more: hasMore,
        next_cursor: hasMore ? page.at(-1)?._id?.toString() || null : null
    };
};

const getChapterReport = async (userId, subjectCode, chapter) => {
    const report = await ensureSubjectReport(userId, subjectCode, { mcqChapter: chapter });
    const { totalQuestions, chapterReport } = requireMcqChapter(report, subjectCode, chapter);
    return chapterStats(chapterReport, totalQuestions);
};

export const AcademicService = {
    async dashboardSummary({ userId, subjectCodes }) {
        const scopeHash = Array.isArray(subjectCodes)
            ? crypto.createHash("sha256").update([...new Set(subjectCodes)].sort().join(",")).digest("hex").slice(0, 16)
            : "ALL";
        return CacheService.cachedReadThrough(
            CACHE_KEYS.ACADEMIC_SUMMARY(userId, scopeHash),
            CACHE_TTL.ACADEMIC_SUMMARY,
            async () => {
                const scopedToSubjects = Array.isArray(subjectCodes);
                const requestedSubjectCodes = scopedToSubjects ? [...new Set(subjectCodes)] : null;
                const userObjectId = new mongoose.Types.ObjectId(userId);
                const attemptedCondition = {
                    $or: [
                        { $gt: [{ $size: { $ifNull: ["$$c.right_pool", []] } }, 0] },
                        { $gt: [{ $size: { $ifNull: ["$$c.wrong_pool", []] } }, 0] },
                        { $gt: [{ $ifNull: ["$$c.total_right_answer", 0] }, 0] },
                        { $gt: [{ $ifNull: ["$$c.total_wrong_answer", 0] }, 0] }
                    ]
                };
                const progressPipeline = [
                    {
                        $match: {
                            user_id: userObjectId,
                            ...(scopedToSubjects ? { subject_code: { $in: requestedSubjectCodes } } : {})
                        }
                    },
                    {
                        $facet: {
                            mcq: [
                                {
                                    $project: {
                                        chapters: {
                                            $filter: {
                                                input: { $ifNull: ["$mcq.chapters", []] },
                                                as: "c",
                                                cond: scopedToSubjects ? true : attemptedCondition
                                            }
                                        }
                                    }
                                },
                                { $unwind: "$chapters" },
                                {
                                    $group: {
                                        _id: null,
                                        total_questions: { $sum: { $ifNull: ["$chapters.total_questions", 0] } },
                                        completed_questions: { $sum: { $size: { $ifNull: ["$chapters.right_pool", []] } } },
                                        total_right_answer: { $sum: { $ifNull: ["$chapters.total_right_answer", 0] } },
                                        total_wrong_answer: { $sum: { $ifNull: ["$chapters.total_wrong_answer", 0] } }
                                    }
                                }
                            ],
                            cq: [
                                { $unwind: "$cq.chapters" },
                                {
                                    $project: {
                                        subject_code: 1,
                                        chapter: "$cq.chapters.chapter",
                                        completed_unique_questions: {
                                            $size: {
                                                $setIntersection: [
                                                    { $ifNull: ["$cq.chapters.unique_cqs_pool", []] },
                                                    { $ifNull: ["$cq.chapters.completed_unique_cqs_pool", []] }
                                                ]
                                            }
                                        }
                                    }
                                },
                                {
                                    $group: {
                                        _id: { subject_code: "$subject_code", chapter: "$chapter" },
                                        completed_unique_questions: { $sum: "$completed_unique_questions" }
                                    }
                                }
                            ],
                            subject_codes: [{ $group: { _id: "$subject_code" } }]
                        }
                    }
                ];
                const progressPromise = AcademicSubjectReport.aggregate(progressPipeline);
                const totalMcqQuestionsPromise = scopedToSubjects
                    ? Mcq.countDocuments({
                        subject_code: { $in: requestedSubjectCodes },
                        ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
                    })
                    : Promise.resolve(null);

                // ✅ CRITICAL FIX FOR LOGGED-IN USERS: Removed hardcoded `unique: true` filter.
                // Now it counts ALL CQs, falling back to counting everything if the flag is missing.
                const cqCatalogPromise = scopedToSubjects
                    ? Cq.aggregate([
                        {
                            $match: {
                                subject_code: { $in: requestedSubjectCodes },
                                ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
                            }
                        },
                        {
                            $group: {
                                _id: { subject_code: "$subject_code", chapter: "$chapter" },
                                total_unique_questions: {
                                    $sum: { $cond: [{ $eq: ["$unique", true] }, 1, 1] } // ✅ Fallback: count as unique even if flag is missing/false
                                }
                            }
                        }
                    ])
                    : Promise.resolve(null);

                const [progressResult, totalMcqQuestions, initialCqCatalog] = await Promise.all([
                    progressPromise,
                    totalMcqQuestionsPromise,
                    cqCatalogPromise
                ]);
                const progress = progressResult[0] || { mcq: [], cq: [], subject_codes: [] };
                const cqSubjectCodes = scopedToSubjects
                    ? requestedSubjectCodes
                    : progress.subject_codes.map(({ _id: subjectCode }) => subjectCode);
                const cqCatalog = initialCqCatalog || (cqSubjectCodes.length ? await Cq.aggregate([
                    {
                        $match: {
                            subject_code: { $in: cqSubjectCodes },
                            ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
                        }
                    },
                    {
                        $group: {
                            _id: { subject_code: "$subject_code", chapter: "$chapter" },
                            total_unique_questions: {
                                $sum: { $cond: [{ $eq: ["$unique", true] }, 1, 1] }
                            }
                        }
                    }
                ]) : []);
                const mcqProgress = progress.mcq[0] || {};
                const totalQuestions = scopedToSubjects
                    ? totalMcqQuestions
                    : mcqProgress.total_questions || 0;
                return {
                    mcq: academicSummaryStats({
                        total_questions: totalQuestions,
                        completed_questions: mcqProgress.completed_questions || 0,
                        total_right_answer: mcqProgress.total_right_answer || 0,
                        total_wrong_answer: mcqProgress.total_wrong_answer || 0
                    }),
                    cq: academicCqSummary({
                        subjectCodes: cqSubjectCodes,
                        catalog: cqCatalog,
                        progress: progress.cq
                    })
                };
            }
        );
    },
    remaining: ({ userId, ...query }) => getPage({ userId, ...query }),
    allQuestions: (query) => getAllQuestions(query),
    wrong: ({ userId, ...query }) => getPage({ userId, ...query, pool: "wrong" }),
    right: ({ userId, ...query }) => getPage({ userId, ...query, pool: "right" }),
    async submitAnswers({ userId, subjectCode, chapter, answers }) {
        const report = await ensureSubjectReport(userId, subjectCode);
        const wasCompleteBefore = isChapterFullyCompleted(report, chapter);
        const chapterExists = report.mcq.chapters.some((entry) => entry.chapter === chapter);
        if (!chapterExists) {
            throw new ApiError(404, "No practice questions are available for this subject and chapter.");
        }
        const questionIds = answers.map(({ question_id }) => new mongoose.Types.ObjectId(question_id));
        const questions = await Mcq.find({
            subject_code: subjectCode,
            chapter,
            ...ACADEMIC_ELIGIBLE_QUESTION_FILTER,
            _id: { $in: questionIds }
        }).select("_id answer").lean();
        if (questions.length !== answers.length) {
            throw new ApiError(400, "One or more question IDs do not belong to this subject and chapter.");
        }
        const questionsById = new Map(questions.map((question) => [question._id.toString(), question]));
        const results = evaluateMcqAnswers(answers, questionsById);
        const answerUpdates = buildMcqAnswerUpdates({ userId, subjectCode, chapter, results });
        if (answerUpdates.length) await AcademicSubjectReport.bulkWrite(answerUpdates);
        if (answers.length > 0) await StreakService.recordActivity(userId);
        await safeDel(CACHE_KEYS.ACADEMIC_REPORT(userId, subjectCode));
        await safeDel(CACHE_KEYS.USER_PROFILE(userId));
        await safeDel(CACHE_KEYS.ACADEMIC_SUMMARY(userId, getScopeHash(subjectCode)));
        const updatedReport = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            { "mcq.chapters.$": 1 }
        ).lean();
        const updatedChapter = updatedReport?.mcq?.chapters?.[0];
        if (!updatedChapter) {
            throw new ApiError(404, "Academic report chapter not found after update.");
        }
        const academicProgress = await trackChapterTransition(userId, subjectCode, chapter, wasCompleteBefore);
        return {
            results,
            progress: chapterStats(updatedChapter, updatedChapter.total_questions),
            ...(academicProgress ? { academicProgress } : {})
        };
    },
    async markDone({ userId, subjectCode, chapter, questionIds }) {
        const report = await ensureSubjectReport(userId, subjectCode);
        const wasCompleteBefore = isChapterFullyCompleted(report, chapter);
        const chapterData = findMcqChapter(report, chapter);
        if (!chapterData) {
            return { marked_count: 0, progress: await getChapterReport(userId, subjectCode, chapter) };
        }
        const wrongPoolIds = new Set((chapterData.wrong_pool || []).map(id => id.toString()));
        const idsToActuallyMove = questionIds.filter(id => wrongPoolIds.has(id));
        const actualMovedCount = idsToActuallyMove.length;
        if (actualMovedCount === 0) {
            return { marked_count: 0, progress: await getChapterReport(userId, subjectCode, chapter) };
        }
        const objectIdsToMove = idsToActuallyMove.map((id) => new mongoose.Types.ObjectId(id));
        const updatePayload = {
            $addToSet: { "mcq.chapters.$[c].right_pool": { $each: objectIdsToMove } },
            $pull: { "mcq.chapters.$[c].wrong_pool": { $in: objectIdsToMove } }
        };
        const wrongAnswersToUnset = {};
        for (const qid of idsToActuallyMove) {
            wrongAnswersToUnset[`mcq.chapters.$[c].wrong_answers.${qid}`] = "";
        }
        if (Object.keys(wrongAnswersToUnset).length > 0) {
            updatePayload.$unset = wrongAnswersToUnset;
        }
        await AcademicSubjectReport.updateOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            updatePayload,
            { arrayFilters: [{ "c.chapter": chapter }] }
        );
        await safeDel(CACHE_KEYS.ACADEMIC_REPORT(userId, subjectCode));
        await safeDel(CACHE_KEYS.USER_PROFILE(userId));
        await safeDel(CACHE_KEYS.ACADEMIC_SUMMARY(userId, getScopeHash(subjectCode)));
        const updatedReport = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            { "mcq.chapters.$": 1 }
        ).lean();
        const updatedChapter = updatedReport?.mcq?.chapters?.[0];
        const academicProgress = await trackChapterTransition(userId, subjectCode, chapter, wasCompleteBefore);
        return {
            marked_count: actualMovedCount,
            progress: updatedChapter ? chapterStats(updatedChapter, updatedChapter.total_questions) : await getChapterReport(userId, subjectCode, chapter),
            ...(academicProgress ? { academicProgress } : {})
        };
    },
    async restart({ userId, subjectCode, chapters }) {
        const report = await ensureSubjectReport(userId, subjectCode);
        const existingChapters = new Set(report.mcq.chapters.map(c => c.chapter));
        const validChapters = chapters.filter(ch => existingChapters.has(ch));
        if (validChapters.length === 0) {
            return { reset_chapters: chapters, deleted_chapters: 0 };
        }
        const statesBeforeReset = validChapters.map(ch => ({
            chapter: ch,
            wasComplete: isChapterFullyCompleted(report, ch)
        }));
        const updatePayload = {
            $set: {
                "mcq.chapters.$[c].right_pool": [],
                "mcq.chapters.$[c].wrong_pool": [],
                "mcq.chapters.$[c].total_right_answer": 0,
                "mcq.chapters.$[c].total_wrong_answer": 0,
                "mcq.chapters.$[c].wrong_answers": {}
            }
        };
        await AcademicSubjectReport.updateOne(
            { user_id: userId, subject_code: subjectCode },
            updatePayload,
            { arrayFilters: [{ "c.chapter": { $in: validChapters } }] }
        );
        await safeDel(CACHE_KEYS.ACADEMIC_REPORT(userId, subjectCode));
        await safeDel(CACHE_KEYS.USER_PROFILE(userId));
        await safeDel(CACHE_KEYS.ACADEMIC_SUMMARY(userId, getScopeHash(subjectCode)));
        let academicProgress = null;
        for (const { chapter, wasComplete } of statesBeforeReset) {
            academicProgress = await trackChapterTransition(userId, subjectCode, chapter, wasComplete) || academicProgress;
        }
        return {
            reset_chapters: chapters,
            deleted_chapters: validChapters.length,
            ...(academicProgress ? { academicProgress } : {})
        };
    },
    async subjectReport({ userId, subjectCode }) {
        return CacheService.cachedReadThrough(
            CACHE_KEYS.ACADEMIC_REPORT(userId, subjectCode),
            CACHE_TTL.ACADEMIC_REPORT,
            async () => {
                const report = await ensureSubjectReport(userId, subjectCode);
                const mcqChapters = [...(report.mcq?.chapters || [])].sort((a, b) => a.chapter - b.chapter);
                const mcqChapterStats = mcqChapters.map((entry) => ({
                    chapter: entry.chapter,
                    ...chapterStats(entry, entry.total_questions)
                }));
                const mcqTotals = mcqChapterStats.reduce((summary, item) => {
                    summary.total_questions += item.total_questions;
                    summary.completed_questions += item.completed_questions;
                    summary.wrong_questions += item.wrong_questions;
                    summary.remaining_questions += item.remaining_questions;
                    summary.total_right_answer += item.total_right_answer;
                    summary.total_wrong_answer += item.total_wrong_answer;
                    summary.total_attempts += item.total_attempts;
                    return summary;
                }, {
                    total_questions: 0,
                    completed_questions: 0,
                    wrong_questions: 0,
                    remaining_questions: 0,
                    total_right_answer: 0,
                    total_wrong_answer: 0,
                    total_attempts: 0
                });
                mcqTotals.completion_percentage = mcqTotals.total_questions
                    ? roundPercent(mcqTotals.completed_questions / mcqTotals.total_questions * 100) : 0;
                mcqTotals.accuracy = mcqTotals.total_attempts
                    ? roundPercent(mcqTotals.total_right_answer / mcqTotals.total_attempts * 100) : 0;
                const cqChapters = [...(report.cq?.chapters || [])].sort((a, b) => a.chapter - b.chapter);
                const cqChapterStats = cqChapters.map(buildCqChapterSummary);
                const cqTotals = cqChapterStats.reduce((summary, item) => {
                    summary.total_cqs += item.total_cqs;
                    summary.total_unique_cqs += item.total_unique_cqs;
                    summary.completed_cqs_count += item.completed_cqs_count;
                    summary.completed_unique_cqs_count += item.completed_unique_cqs_count;
                    summary.remaining_cqs += item.remaining_cqs;
                    summary.remaining_unique_cqs += item.remaining_unique_cqs;
                    return summary;
                }, {
                    total_cqs: 0,
                    total_unique_cqs: 0,
                    completed_cqs_count: 0,
                    completed_unique_cqs_count: 0,
                    remaining_cqs: 0,
                    remaining_unique_cqs: 0
                });
                if (!mcqChapters.length && !cqChapters.length) {
                    throw new ApiError(404, "No academic questions are available for this subject.");
                }
                return {
                    subject_code: subjectCode,
                    mcq: {
                        chapters: mcqChapterStats,
                        totals: mcqTotals
                    },
                    cq: {
                        chapters: cqChapterStats,
                        totals: cqTotals
                    }
                };
            }
        );
    },
    async getCqChapterSummary({ userId, subjectCode, chapter }) {
        const report = await ensureSubjectReport(userId, subjectCode, { cqChapter: chapter });
        const cqChapter = getCqChapterData(report, chapter);
        if (!cqChapter) {
            throw new ApiError(404, "No CQ practice questions are available for this subject and chapter.");
        }
        return buildCqChapterSummary(cqChapter);
    },
    async getCqQuestions({ userId, subjectCode, chapter, topicId, unique, limit, cursor }) {
        const filter = buildCqQueryFilter({ subjectCode, chapter, topicId, unique });
        const query = cursor
            ? { ...filter, _id: { $gt: new mongoose.Types.ObjectId(cursor) } }
            : filter;
        const [questions, progressReport] = await Promise.all([
            Cq.find(query)
                .select(cqQuestionProjection)
                .sort({ _id: 1 })
                .limit(limit + 1)
                .lean(),
            AcademicSubjectReport.findOne({
                user_id: userId,
                subject_code: subjectCode,
                "cq.chapters.chapter": chapter
            })
                .select({ "cq.chapters.$": 1, initialized_at: 1 })
                .lean()
        ]);
        if (!cursor && questions.length === 0) {
            throw new ApiError(404, "No CQ practice questions are available for the specified criteria.");
        }
        const progressChapter = progressReport?.cq?.chapters?.[0];
        const progressTopics = progressChapter?.topics instanceof Map
            ? [...progressChapter.topics.values()]
            : Object.values(progressChapter?.topics || {});
        const completedIds = new Set([
            ...(progressChapter?.completed_cqs_pool || []),
            ...(progressChapter?.completed_unique_cqs_pool || []),
            ...progressTopics.flatMap((topic) => topic.completed_questions_pool || [])
        ].map((id) => id.toString()));
        const hasMore = questions.length > limit;
        const page = questions.slice(0, limit);
        return {
            questions: page.map((q) => ({
                ...q,
                _id: q._id.toString(),
                completed: completedIds.has(q._id.toString()),
                answers: q.answers instanceof Map ? Object.fromEntries(q.answers) : q.answers
            })),
            has_more: hasMore,
            next_cursor: hasMore ? page.at(-1)?._id?.toString() || null : null
        };
    },
    async markCqDone({ userId, subjectCode, chapter, questionIds }) {
        const report = await ensureSubjectReport(userId, subjectCode);
        const wasCompleteBefore = isChapterFullyCompleted(report, chapter);
        const objectIds = questionIds.map((id) => new mongoose.Types.ObjectId(id));
        const questions = await Cq.find({
            _id: { $in: objectIds },
            subject_code: subjectCode,
            chapter: chapter,
            ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
        }).select("_id unique practice_pattern_id").lean();
        if (questions.length !== questionIds.length) {
            throw new ApiError(400, "One or more question IDs do not belong to this subject and chapter.");
        }
        const completedByTopic = new Map();
        const completedUniqueIds = [];
        for (const q of questions) {
            const topicId = q.practice_pattern_id || UNCLASSIFIED_TOPIC_ID;
            if (!completedByTopic.has(topicId)) completedByTopic.set(topicId, []);
            completedByTopic.get(topicId).push(q._id);
            if (q.unique) completedUniqueIds.push(q._id);
        }
        const addToSet = {
            "cq.chapters.$[chapter].completed_cqs_pool": { $each: questions.map((q) => q._id) }
        };
        if (completedUniqueIds.length) {
            addToSet["cq.chapters.$[chapter].completed_unique_cqs_pool"] = { $each: completedUniqueIds };
        }
        for (const [topicId, ids] of completedByTopic) {
            addToSet[`cq.chapters.$[chapter].topics.${topicId}.completed_questions_pool`] = { $each: ids };
        }
        const updateResult = await AcademicSubjectReport.updateOne(
            { user_id: userId, subject_code: subjectCode, "cq.chapters.chapter": chapter },
            { $addToSet: addToSet },
            { arrayFilters: [{ "chapter.chapter": chapter }] }
        );
        if (updateResult.matchedCount !== 1) {
            throw new ApiError(404, "CQ chapter progress could not be saved.");
        }
        await safeDel(CACHE_KEYS.ACADEMIC_REPORT(userId, subjectCode));
        await safeDel(CACHE_KEYS.USER_PROFILE(userId));
        await safeDel(CACHE_KEYS.ACADEMIC_SUMMARY(userId, getScopeHash(subjectCode)));
        const updatedReport = await AcademicSubjectReport.findOne({
            user_id: userId,
            subject_code: subjectCode,
            "cq.chapters.chapter": chapter
        }).select({ "cq.chapters.$": 1 }).lean();
        const updatedChapter = updatedReport?.cq?.chapters?.[0];
        if (!updatedChapter) {
            throw new Error("CQ progress was saved but could not be reloaded.");
        }
        const persistedIds = new Set((updatedChapter.completed_cqs_pool || []).map((id) => id.toString()));
        if (questions.some((question) => !persistedIds.has(question._id.toString()))) {
            throw new Error("CQ progress update did not persist every requested question.");
        }
        const academicProgress = await trackChapterTransition(userId, subjectCode, chapter, wasCompleteBefore);
        return {
            ...buildCqChapterSummary(updatedChapter),
            ...(academicProgress ? { academicProgress } : {})
        };
    },
    async resetCqProgress({ userId, subjectCode, chapter }) {
        const report = await ensureSubjectReport(userId, subjectCode);
        const wasCompleteBefore = isChapterFullyCompleted(report, chapter);
        const cqChapter = getCqChapterData(report, chapter);
        if (!cqChapter) {
            throw new ApiError(404, "No CQ practice questions are available for this subject and chapter.");
        }
        const topics = cqChapter.topics instanceof Map
            ? [...cqChapter.topics.values()]
            : Object.values(cqChapter.topics || {});
        const hasProgress = (cqChapter.completed_cqs_pool || []).length > 0
            || (cqChapter.completed_unique_cqs_pool || []).length > 0
            || topics.some((topic) => (topic.completed_questions_pool || []).length > 0);
        if (!hasProgress) {
            return buildCqChapterSummary(cqChapter);
        }
        const updatePayload = {
            $set: {
                "cq.chapters.$[c].completed_cqs_pool": [],
                "cq.chapters.$[c].completed_unique_cqs_pool": []
            }
        };
        for (const topic of topics) {
            if ((topic.completed_questions_pool || []).length > 0) {
                updatePayload.$set[`cq.chapters.$[c].topics.${topic.topic_id}.completed_questions_pool`] = [];
            }
        }
        await AcademicSubjectReport.updateOne(
            { user_id: userId, subject_code: subjectCode, "cq.chapters.chapter": chapter },
            updatePayload,
            { arrayFilters: [{ "c.chapter": chapter }] }
        );
        await safeDel(CACHE_KEYS.ACADEMIC_REPORT(userId, subjectCode));
        await safeDel(CACHE_KEYS.USER_PROFILE(userId));
        await safeDel(CACHE_KEYS.ACADEMIC_SUMMARY(userId, getScopeHash(subjectCode)));
        const updatedReport = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "cq.chapters.chapter": chapter },
            { "cq.chapters.$": 1 }
        ).lean();
        const academicProgress = await trackChapterTransition(userId, subjectCode, chapter, wasCompleteBefore);
        return {
            ...buildCqChapterSummary(updatedReport.cq.chapters[0]),
            ...(academicProgress ? { academicProgress } : {})
        };
    },
};