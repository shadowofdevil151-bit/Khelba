import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { AcademicSubjectReport } from "../../models/academicSubjectReport.model.js";
import { Mcq } from "../../models/mcq.model.js";
import { Cq } from "../../models/cq.model.js";
import { ACADEMIC_ELIGIBLE_QUESTION_FILTER } from "./academic.constants.js";
import { StreakService } from "../../services/streak.service.js";

const UNCLASSIFIED_TOPIC_ID = "unclassified";
const UNCLASSIFIED_TOPIC_NAME = "Unclassified";

const questionProjection = [
    "_id", "board", "college", "year", "question_number", "context", "question",
    "options", "sub_statements", "sub_question", "has_image", "image",
    "subject_code", "chapter"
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

// ==========================================
//           STAT HELPERS (unchanged API)
// ==========================================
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

// ==========================================
//           CQ SUMMARY HELPER
// ==========================================
const buildCqChapterSummary = (cqChapter) => {
    // 🚀 OPTIMIZATION: Avoid intermediate array allocations by iterating directly into the Set.
    // Previously, `.map(id => id.toString())` created a brand new array in memory for every single pool.
    const completedCqsSet = new Set();
    for (const id of (cqChapter.completed_cqs_pool || [])) completedCqsSet.add(id.toString());

    const completedUniqueCqsSet = new Set();
    for (const id of (cqChapter.completed_unique_cqs_pool || [])) completedUniqueCqsSet.add(id.toString());

    const topics = [];
    for (const [topicId, topic] of Object.entries(cqChapter.topics || {})) {
        const completedIds = new Set();
        for (const id of (topic.completed_questions_pool || [])) completedIds.add(id.toString());

        // 🚀 OPTIMIZATION: Count matches directly without allocating a new array for uniqueIds.
        // Previously, we mapped unique_question_ids to strings, then filtered them.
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

// ==========================================
//           CATALOG BUILDER (Questions DB)
// ==========================================
const buildSubjectCatalog = async (subjectCode) => {
    // 🚀 OPTIMIZATION: Reduced from 3 queries to 2. 
    // MongoDB now builds the unique ID arrays internally.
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
                    total_unique_questions: {
                        $sum: { $cond: [{ $eq: ["$unique", true] }, 1, 0] }
                    },
                    topic_name: {
                        $first: { $ifNull: ["$practice_pattern_label", UNCLASSIFIED_TOPIC_NAME] }
                    },
                    frequency_rank: { $min: "$frequency_rank" },
                    frequency_count: { $max: "$frequency_count" },
                    most_frequent: {
                        $max: { $cond: [{ $eq: ["$most_frequent", true] }, true, false] }
                    },
                    // 🚀 NEW: Collect unique CQ IDs directly inside MongoDB's C++ engine
                    unique_question_ids: {
                        $push: {
                            $cond: [
                                { $eq: ["$unique", true] },
                                "$_id",
                                "$$REMOVE" // Skips pushing if the condition is false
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

        // 🚀 OPTIMIZATION: Directly append the pre-computed unique IDs from MongoDB
        const uniqueIds = row.unique_question_ids || [];
        if (uniqueIds.length > 0) {
            chapterEntry.unique_cqs_pool.push(...uniqueIds);
        }

        chapterEntry.topics[topicId] = {
            topic_id: topicId,
            topic_name: row.topic_name || UNCLASSIFIED_TOPIC_NAME,
            total_questions: row.total_questions,
            total_unique_questions: row.total_unique_questions,
            unique_question_ids: uniqueIds, // Directly from DB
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

// ==========================================
//           EAGER REPORT INITIALIZATION
// ==========================================
const ensureSubjectReport = async (userId, subjectCode, { asDocument = false } = {}) => {
    const filter = { user_id: userId, subject_code: subjectCode };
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

// ==========================================
//           MCQ PAGINATION
// ==========================================
const getPage = async ({ userId, subjectCode, chapter, limit, cursor, pool, randomize = false, excludeIds = [] }) => {
    const report = await ensureSubjectReport(userId, subjectCode);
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
    const report = await ensureSubjectReport(userId, subjectCode);
    const { totalQuestions, chapterReport } = requireMcqChapter(report, subjectCode, chapter);
    return chapterStats(chapterReport, totalQuestions);
};

// ==========================================
//           MAIN SERVICE
// ==========================================
export const AcademicService = {
    async dashboardSummary({ userId, subjectCodes }) {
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
        const cqCatalogPromise = scopedToSubjects
            ? Cq.aggregate([
                {
                    $match: {
                        subject_code: { $in: requestedSubjectCodes },
                        unique: true,
                        ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
                    }
                },
                {
                    $group: {
                        _id: { subject_code: "$subject_code", chapter: "$chapter" },
                        total_unique_questions: { $sum: 1 }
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
                    unique: true,
                    ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
                }
            },
            {
                $group: {
                    _id: { subject_code: "$subject_code", chapter: "$chapter" },
                    total_unique_questions: { $sum: 1 }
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
    },

    remaining: ({ userId, ...query }) => getPage({ userId, ...query }),
    allQuestions: (query) => getAllQuestions(query),
    wrong: ({ userId, ...query }) => getPage({ userId, ...query, pool: "wrong" }),
    right: ({ userId, ...query }) => getPage({ userId, ...query, pool: "right" }),

    async submitAnswers({ userId, subjectCode, chapter, answers }) {
        const report = await ensureSubjectReport(userId, subjectCode, { asDocument: true });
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
        const questionsById = new Map(questions.map((question) => [question._id.toString(), question.answer]));
        // FIX: Removed the redundant query below. We already have the 'report' from above!
        // OLD CODE: const report = await AcademicSubjectReport.findOne({ user_id: userId, subject_code: subjectCode });
        if (!report) throw new ApiError(404, "Academic report is unavailable for this subject.");
        const chapterIndex = report.mcq.chapters.findIndex((entry) => entry.chapter === chapter);
        if (chapterIndex === -1) {
            throw new ApiError(404, "No practice questions are available for this subject and chapter.");
        }
        const mcqChapter = report.mcq.chapters[chapterIndex];
        const wrongAnswers = ensureWrongAnswersMap(mcqChapter);
        for (const { question_id, answer } of answers) {
            const correct = questionsById.get(question_id).answer === answer;
            const qid = new mongoose.Types.ObjectId(question_id);
            if (correct) {
                if (!mcqChapter.right_pool.some((id) => id.toString() === question_id)) {
                    mcqChapter.right_pool.push(qid);
                }
                mcqChapter.wrong_pool = mcqChapter.wrong_pool.filter((id) => id.toString() !== question_id);
                wrongAnswers.delete(question_id);
                mcqChapter.total_right_answer += 1;
            } else {
                if (!mcqChapter.wrong_pool.some((id) => id.toString() === question_id)) {
                    mcqChapter.wrong_pool.push(qid);
                }
                mcqChapter.right_pool = mcqChapter.right_pool.filter((id) => id.toString() !== question_id);
                wrongAnswers.set(question_id, answer);
                mcqChapter.total_wrong_answer += 1;
            }
        }
        report.markModified(`mcq.chapters.${chapterIndex}`);
        await report.save();
        if (answers.length > 0) await StreakService.recordActivity(userId);
        return {
            results: answers.map(({ question_id, answer }) => ({
                question_id,
                selected_answer: answer,
                correct_answer: questionsById.get(question_id).answer,
                correct: questionsById.get(question_id).answer === answer
            })),
            progress: chapterStats(mcqChapter, mcqChapter.total_questions)
        };
    },
    async markDone({ userId, subjectCode, chapter, questionIds }) {
        const report = await AcademicSubjectReport.findOne({ user_id: userId, subject_code: subjectCode });
        const chapterIndex = report
            ? report.mcq.chapters.findIndex((entry) => entry.chapter === chapter)
            : -1;
        if (chapterIndex === -1) {
            return { marked_count: 0, progress: await getChapterReport(userId, subjectCode, chapter) };
        }
        const mcqChapter = report.mcq.chapters[chapterIndex];
        const requested = new Set(questionIds);
        const idsToMove = [];
        mcqChapter.wrong_pool = mcqChapter.wrong_pool.filter((id) => {
            const idStr = id.toString();
            if (!requested.has(idStr)) return true;
            idsToMove.push(id);
            mcqChapter.wrong_answers?.delete(idStr);
            return false;
        });
        for (const id of idsToMove) {
            if (!mcqChapter.right_pool.some((existing) => existing.toString() === id.toString())) {
                mcqChapter.right_pool.push(id);
            }
        }
        if (idsToMove.length > 0) {
            report.markModified(`mcq.chapters.${chapterIndex}`);
            await report.save();
        }
        return {
            marked_count: idsToMove.length,
            progress: await getChapterReport(userId, subjectCode, chapter)
        };
    },
    async restart({ userId, subjectCode, chapters }) {
        const report = await AcademicSubjectReport.findOne({ user_id: userId, subject_code: subjectCode });
        if (!report) return { reset_chapters: chapters, deleted_chapters: 0 };
        const targets = new Set(chapters);
        let resetCount = 0;
        report.mcq.chapters.forEach((entry, index) => {
            if (!targets.has(entry.chapter)) return;
            entry.right_pool = [];
            entry.wrong_pool = [];
            entry.wrong_answers = new Map();
            entry.total_right_answer = 0;
            entry.total_wrong_answer = 0;
            resetCount += 1;
            report.markModified(`mcq.chapters.${index}`);
        });
        if (resetCount > 0) await report.save();
        return { reset_chapters: chapters, deleted_chapters: resetCount };
    },
    async submitAnswers({ userId, subjectCode, chapter, answers }) {
        // 🚀 OPTIMIZATION: Fetch as lean document. We no longer need the heavy Mongoose document instance.
        const report = await ensureSubjectReport(userId, subjectCode);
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
        const questionsById = new Map(questions.map((question) => [question._id.toString(), question.answer]));

        // 🚀 OPTIMIZATION: Build atomic update operators instead of mutating a massive JS object.
        const rightToAdd = [];
        const wrongToAdd = [];
        const rightToPull = [];
        const wrongToPull = [];
        const wrongAnswersToSet = {};
        const wrongAnswersToUnset = {};
        let incRight = 0;
        let incWrong = 0;

        for (const { question_id, answer } of answers) {
            const correct = questionsById.get(question_id).answer === answer;
            const qid = new mongoose.Types.ObjectId(question_id);
            if (correct) {
                rightToAdd.push(qid);
                wrongToPull.push(qid);
                wrongAnswersToUnset[`wrong_answers.${question_id}`] = "";
                incRight += 1; // Preserves original logic: increments even if already in pool
            } else {
                wrongToAdd.push(qid);
                rightToPull.push(qid);
                wrongAnswersToSet[`wrong_answers.${question_id}`] = answer;
                incWrong += 1; // Preserves original logic: increments even if already in pool
            }
        }

        const updatePayload = {};
        if (rightToAdd.length) updatePayload.$addToSet = { "mcq.chapters.$[c].right_pool": { $each: rightToAdd } };
        if (wrongToAdd.length) {
            updatePayload.$addToSet = updatePayload.$addToSet || {};
            updatePayload.$addToSet["mcq.chapters.$[c].wrong_pool"] = { $each: wrongToAdd };
        }
        if (rightToPull.length) updatePayload.$pull = { "mcq.chapters.$[c].right_pool": { $in: rightToPull } };
        if (wrongToPull.length) {
            updatePayload.$pull = updatePayload.$pull || {};
            updatePayload.$pull["mcq.chapters.$[c].wrong_pool"] = { $in: wrongToPull };
        }
        if (Object.keys(wrongAnswersToSet).length) {
            updatePayload.$set = updatePayload.$set || {};
            for (const [key, val] of Object.entries(wrongAnswersToSet)) {
                updatePayload.$set[`mcq.chapters.$[c].${key}`] = val;
            }
        }
        if (Object.keys(wrongAnswersToUnset).length) {
            updatePayload.$unset = updatePayload.$unset || {};
            for (const key of Object.keys(wrongAnswersToUnset)) {
                updatePayload.$unset[`mcq.chapters.$[c].${key}`] = "";
            }
        }
        if (incRight > 0) updatePayload.$inc = { "mcq.chapters.$[c].total_right_answer": incRight };
        if (incWrong > 0) {
            updatePayload.$inc = updatePayload.$inc || {};
            updatePayload.$inc["mcq.chapters.$[c].total_wrong_answer"] = incWrong;
        }

        // 🚀 OPTIMIZATION: Single atomic network trip to MongoDB. No Node.js serialization bloat.
        await AcademicSubjectReport.updateOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            updatePayload,
            { arrayFilters: [{ "c.chapter": chapter }] }
        );

        if (answers.length > 0) await StreakService.recordActivity(userId);

        // Fetch only the specific updated chapter to calculate progress (Lightweight projection)
        const updatedReport = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            { "mcq.chapters.$": 1 }
        ).lean();

        const updatedChapter = updatedReport?.mcq?.chapters?.[0];
        if (!updatedChapter) {
            throw new ApiError(404, "Academic report chapter not found after update.");
        }

        return {
            results: answers.map(({ question_id, answer }) => ({
                question_id,
                selected_answer: answer,
                correct_answer: questionsById.get(question_id).answer,
                correct: questionsById.get(question_id).answer === answer
            })),
            progress: chapterStats(updatedChapter, updatedChapter.total_questions)
        };
    },
    async markDone({ userId, subjectCode, chapter, questionIds }) {
        // 🚀 OPTIMIZATION: Fetch ONLY the specific chapter's arrays to calculate the exact moved count.
        // This prevents loading the massive 5MB+ document into RAM while preserving exact business logic.
        const report = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            { "mcq.chapters.$": 1 }
        ).lean();

        const chapterData = report?.mcq?.chapters?.[0];
        if (!chapterData) {
            return { marked_count: 0, progress: await getChapterReport(userId, subjectCode, chapter) };
        }

        // Calculate exact IDs that are actually in the wrong_pool (Edge case: ignores IDs already in right_pool)
        const wrongPoolIds = new Set((chapterData.wrong_pool || []).map(id => id.toString()));
        const idsToActuallyMove = questionIds.filter(id => wrongPoolIds.has(id));
        const actualMovedCount = idsToActuallyMove.length;

        if (actualMovedCount === 0) {
            return { marked_count: 0, progress: await getChapterReport(userId, subjectCode, chapter) };
        }

        const objectIdsToMove = idsToActuallyMove.map((id) => new mongoose.Types.ObjectId(id));

        // 🚀 OPTIMIZATION: Atomic array manipulation and Map key removal.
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

        // Fetch only the specific updated chapter to calculate progress
        const updatedReport = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            { "mcq.chapters.$": 1 }
        ).lean();

        const updatedChapter = updatedReport?.mcq?.chapters?.[0];

        return {
            marked_count: actualMovedCount, // 🎯 PERFECT SEMANTIC MATCH: Only counts IDs actually moved from wrong_pool
            progress: updatedChapter ? chapterStats(updatedChapter, updatedChapter.total_questions) : await getChapterReport(userId, subjectCode, chapter)
        };
    },
    async restart({ userId, subjectCode, chapters }) {
        // 🚀 OPTIMIZATION: Fetch ONLY chapter numbers to verify existence. Zero array bloat.
        const report = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode },
            { "mcq.chapters.chapter": 1 }
        ).lean();

        if (!report) return { reset_chapters: chapters, deleted_chapters: 0 };

        const existingChapters = new Set(report.mcq.chapters.map(c => c.chapter));
        const validChapters = chapters.filter(ch => existingChapters.has(ch));

        if (validChapters.length === 0) {
            return { reset_chapters: chapters, deleted_chapters: 0 };
        }

        // 🚀 OPTIMIZATION: Reset multiple chapters in a single atomic DB operation.
        const updatePayload = {
            $set: {
                "mcq.chapters.$[c].right_pool": [],
                "mcq.chapters.$[c].wrong_pool": [],
                "mcq.chapters.$[c].total_right_answer": 0,
                "mcq.chapters.$[c].total_wrong_answer": 0,
                "mcq.chapters.$[c].wrong_answers": {} // Resets the Map to an empty object
            }
        };

        await AcademicSubjectReport.updateOne(
            { user_id: userId, subject_code: subjectCode },
            updatePayload,
            { arrayFilters: [{ "c.chapter": { $in: validChapters } }] }
        );

        return { reset_chapters: chapters, deleted_chapters: validChapters.length };
    },

    async subjectReport({ userId, subjectCode }) {
        const report = await ensureSubjectReport(userId, subjectCode);

        // ==========================================
        // MCQ PROCESSING
        // ==========================================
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

        // ==========================================
        // CQ PROCESSING
        // ==========================================
        const cqChapters = [...(report.cq?.chapters || [])].sort((a, b) => a.chapter - b.chapter);

        // 🚀 OPTIMIZATION: Reuse the highly optimized helper instead of duplicating 40 lines of logic.
        // This automatically applies the zero-allocation loop optimizations to the main report endpoint.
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

        // ==========================================
        // VALIDATION & RESPONSE
        // ==========================================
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
    },

    // ==========================================
    //           CQ: CHAPTER SUMMARY
    // ==========================================
    async getCqChapterSummary({ userId, subjectCode, chapter }) {
        const report = await ensureSubjectReport(userId, subjectCode);
        const cqChapter = getCqChapterData(report, chapter);

        if (!cqChapter) {
            throw new ApiError(404, "No CQ practice questions are available for this subject and chapter.");
        }

        return buildCqChapterSummary(cqChapter);
    },

    // ==========================================
    //           CQ: QUESTIONS FETCHING
    // ==========================================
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
                .select({ "cq.chapters.$": 1 })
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

    // ==========================================
    //           CQ: MARK AS DONE
    // ==========================================
    async markCqDone({ userId, subjectCode, chapter, questionIds }) {
        const report = await AcademicSubjectReport.findOne({
            user_id: userId,
            subject_code: subjectCode,
            "cq.chapters.chapter": chapter
        }).select({ "cq.chapters.$": 1 });
        if (!report) {
            throw new ApiError(404, "Academic report not found for this subject.");
        }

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

        return buildCqChapterSummary(updatedChapter);
    },

    async resetCqProgress({ userId, subjectCode, chapter }) {
        // 🚀 OPTIMIZATION: Fetch ONLY the specific chapter to check for progress.
        const report = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "cq.chapters.chapter": chapter },
            { "cq.chapters.$": 1 }
        ).lean();

        if (!report) {
            throw new ApiError(404, "Academic report not found for this subject.");
        }

        const cqChapter = report.cq.chapters[0];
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

        // 🚀 OPTIMIZATION: Atomic reset. Zero Node.js serialization bloat.
        const updatePayload = {
            $set: {
                "cq.chapters.$[c].completed_cqs_pool": [],
                "cq.chapters.$[c].completed_unique_cqs_pool": []
            }
        };

        // Reset each topic's completed_questions_pool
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

        // Fetch the updated chapter to return the summary
        const updatedReport = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "cq.chapters.chapter": chapter },
            { "cq.chapters.$": 1 }
        ).lean();

        return buildCqChapterSummary(updatedReport.cq.chapters[0]);
    },

};