import mongoose from "mongoose";
import { Mcq } from "../../models/mcq.model.js";
import { Cq } from "../../models/cq.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { setTotalSystemChapters } from "../academic/academic.level.js";

export const AdminContentService = {
    async getUnverifiedQuestions({ type = "mcq", page = 1, limit = 20, subjectCode, chapter }) {
        const Model = type === "cq" ? Cq : Mcq;
        const filter = { "verification.status": "unverified" };
        if (subjectCode) filter.subject_code = subjectCode;
        if (chapter) filter.chapter = Number(chapter);
        const projection = type === "cq"
            ? "subject_code chapter context question_number questions verification createdAt"
            : "subject_code chapter context question question_number options sub_statements sub_question verification createdAt";

        const [items, total] = await Promise.all([
            Model.find(filter)
                .select(projection)
                .sort({ createdAt: 1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Model.countDocuments(filter)
        ]);

        return {
            items,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
        };
    },

    async bulkUpdateVerification({ type = "mcq", questionIds, status, note, adminId }) {
        if (!["verified", "rejected", "flagged"].includes(status)) {
            throw new ApiError(400, "Invalid verification status.");
        }
        const Model = type === "cq" ? Cq : Mcq;
        const ids = questionIds.map(id => new mongoose.Types.ObjectId(id));

        const result = await Model.updateMany(
            { _id: { $in: ids } },
            {
                $set: {
                    "verification.status": status,
                    "verification.verifiedBy": adminId,
                    "verification.verifiedAt": new Date(),
                    "verification.note": note || null
                }
            }
        );

        return { modifiedCount: result.modifiedCount };
    },
    
    async recalculateAcademicChapters() {
        const [mcqChapters, cqChapters] = await Promise.all([
            Mcq.aggregate([
                { $match: { "verification.status": { $ne: "rejected" } } },
                { $group: { _id: { subject_code: "$subject_code", chapter: "$chapter" } } }
            ]),
            Cq.aggregate([
                { $match: { "verification.status": { $ne: "rejected" } } },
                { $group: { _id: { subject_code: "$subject_code", chapter: "$chapter" } } }
            ])
        ]);

        const uniqueChapters = new Set();
        for (const doc of mcqChapters) uniqueChapters.add(`${doc._id.subject_code}:${doc._id.chapter}`);
        for (const doc of cqChapters) uniqueChapters.add(`${doc._id.subject_code}:${doc._id.chapter}`);

        const total = uniqueChapters.size;
        await setTotalSystemChapters(total);
        return { totalSystemChapters: total };
    },
};

