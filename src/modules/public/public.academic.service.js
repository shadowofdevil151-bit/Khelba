// src/modules/public/public.academic.service.js
import { Mcq } from "../../models/mcq.model.js";
import { Cq } from "../../models/cq.model.js";
import { ACADEMIC_ELIGIBLE_QUESTION_FILTER } from "../academic/academic.constants.js";
import { ApiError } from "../../utils/ApiError.js";

const CQ_TEASER_MAX = 5;
const UNCLASSIFIED_TOPIC_ID = "unclassified";
const UNCLASSIFIED_TOPIC_NAME = "Unclassified";

export const PublicAcademicService = {
    async getTeaser({ subjectCode, chapter, type, limit, unique, topicId }) {
        if (!subjectCode || !chapter) throw new ApiError(400, "subject_code and chapter are required.");
        const isUnique = unique === true || unique === "true";
        const filter = {
            subject_code: subjectCode,
            chapter: Number(chapter),
            ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
        };
        if (type === "cq") {
            if (isUnique) filter.unique = true;
            if (topicId) {
                filter.practice_pattern_id = topicId === UNCLASSIFIED_TOPIC_ID ? null : topicId;
            }
        }
        // CQ teasers are hard-capped. MCQ teasers keep the old behavior.
        const defaultLimit = type === "cq" ? CQ_TEASER_MAX : 10;
        const maxLimit = type === "cq" ? CQ_TEASER_MAX : 20;
        const safeLimit = Math.max(1, Math.min(Number(limit) || defaultLimit, maxLimit));
        if (type === "mcq") {
            const questions = await Mcq.find(filter)
                .select("_id question_number context question options sub_statements sub_question has_image image answer explanation")
                .limit(safeLimit)
                .lean();
            return questions.map(q => ({ ...q, _id: q._id.toString() }));
        }
        if (type === "cq") {
            const questions = await Cq.find(filter)
                .select("_id question_number context questions has_image image answers unique")
                .sort({ _id: 1 })
                .limit(safeLimit)
                .lean();
            return questions.map(q => ({
                ...q,
                _id: q._id.toString(),
                answers: q.answers instanceof Map ? Object.fromEntries(q.answers) : q.answers
            }));
        }
        throw new ApiError(400, "Invalid type. Must be 'mcq' or 'cq'.");
    },

    async getCatalogStats({ subjectCodes }) {
        if (!subjectCodes) throw new ApiError(400, "subject_codes are required.");
        const codes = Array.isArray(subjectCodes)
            ? subjectCodes
            : String(subjectCodes).split(',').map(c => c.trim()).filter(Boolean);
        if (!codes.length) throw new ApiError(400, "subject_codes are required.");

        const [mcqStats, cqStats] = await Promise.all([
            Mcq.aggregate([
                { $match: { subject_code: { $in: codes }, ...ACADEMIC_ELIGIBLE_QUESTION_FILTER } },
                { $group: { _id: { subject_code: "$subject_code", chapter: "$chapter" }, total_questions: { $sum: 1 } } },
                { $sort: { "_id.subject_code": 1, "_id.chapter": 1 } }
            ]),
            Cq.aggregate([
                { $match: { subject_code: { $in: codes }, ...ACADEMIC_ELIGIBLE_QUESTION_FILTER } },
                {
                    $group: {
                        // _id contains ONLY grouping expressions — never accumulators.
                        _id: {
                            subject_code: "$subject_code",
                            chapter: "$chapter",
                            topic_id: { $ifNull: ["$practice_pattern_id", UNCLASSIFIED_TOPIC_ID] }
                        },
                        // Accumulators live OUTSIDE _id.
                        topic_name: { $first: { $ifNull: ["$practice_pattern_label", UNCLASSIFIED_TOPIC_NAME] } },
                        total_cqs: { $sum: 1 },
                        // STRICT: same semantics as authenticated buildSubjectCatalog.
                        total_unique_cqs: { $sum: { $cond: [{ $eq: ["$unique", true] }, 1, 0] } }
                    }
                },
                { $sort: { "_id.subject_code": 1, "_id.chapter": 1, total_cqs: -1 } }
            ])
        ]);

        const mcqBySubject = {};
        for (const stat of mcqStats) {
            const code = stat._id.subject_code;
            if (!mcqBySubject[code]) mcqBySubject[code] = { chapters: [] };
            mcqBySubject[code].chapters.push({ chapter: stat._id.chapter, total_questions: stat.total_questions });
        }

        const cqBySubject = {};
        for (const stat of cqStats) {
            const code = stat._id.subject_code;
            const chapterNumber = stat._id.chapter;
            if (!cqBySubject[code]) cqBySubject[code] = { chapters: [] };
            let chapterEntry = cqBySubject[code].chapters.find((c) => c.chapter === chapterNumber);
            if (!chapterEntry) {
                chapterEntry = { chapter: chapterNumber, total_cqs: 0, total_unique_cqs: 0, topics: [] };
                cqBySubject[code].chapters.push(chapterEntry);
            }
            chapterEntry.total_cqs += stat.total_cqs;
            chapterEntry.total_unique_cqs += stat.total_unique_cqs;
            chapterEntry.topics.push({
                topic_id: stat._id.topic_id,
                topic_name: stat.topic_name,
                total_questions: stat.total_cqs,
                total_unique_questions: stat.total_unique_cqs
            });
        }
        return { mcq: mcqBySubject, cq: cqBySubject };
    }
};