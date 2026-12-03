import mongoose from "mongoose";
import { serverConfig } from "../config/env.js";

// ==========================================
// 1. MCQ CHAPTER (catalog totals + user progress)
// ==========================================
const mcqChapterSchema = new mongoose.Schema(
    {
        chapter: { type: Number, required: true },
        // STATIC CATALOG (written once at initialization)
        total_questions: { type: Number, default: 0, min: 0 },
        // USER PROGRESS
        right_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Mcq" }], default: [] },
        wrong_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Mcq" }], default: [] },
        wrong_answers: { type: Map, of: String, default: {} },
        total_right_answer: { type: Number, default: 0, min: 0 },
        total_wrong_answer: { type: Number, default: 0, min: 0 }
    },
    { _id: false }
);

// ==========================================
// 2. CQ TOPIC (practice pattern)
// ==========================================
const cqTopicSchema = new mongoose.Schema(
    {
        topic_id: { type: String, required: true },        // practice_pattern_id
        topic_name: { type: String, required: true },      // practice_pattern_label
        // STATIC CATALOG
        total_questions: { type: Number, default: 0, min: 0 },
        total_unique_questions: { type: Number, default: 0, min: 0 },
        unique_question_ids: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Cq" }], default: [] },
        frequency_rank: { type: Number, default: null },
        frequency_count: { type: Number, default: null },
        most_frequent: { type: Boolean, default: false },
        // USER PROGRESS (frontend intersects with unique_question_ids to know unique completion)
        completed_questions_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Cq" }], default: [] }
    },
    { _id: false }
);

// ==========================================
// 3. CQ CHAPTER
// ==========================================
const cqChapterSchema = new mongoose.Schema(
    {
        chapter: { type: Number, required: true },
        // STATIC CATALOG
        total_cqs: { type: Number, default: 0, min: 0 },
        total_unique_cqs: { type: Number, default: 0, min: 0 },
        // Every unique CQ id in this chapter (the "unique mode" playlist)
        unique_cqs_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Cq" }], default: [] },
        topics: { type: Map, of: cqTopicSchema, default: {} },
        // USER PROGRESS
        completed_cqs_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Cq" }], default: [] },
        completed_unique_cqs_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Cq" }], default: [] }
    },
    { _id: false }
);

// ==========================================
// 4. MAIN UNIFIED REPORT
// ==========================================
const academicSubjectReportSchema = new mongoose.Schema(
    {
        user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        subject_code: { type: String, required: true, trim: true },
        // Set only after the FULL catalog (all chapters + all topics) has been persisted.
        initialized_at: { type: Date, default: null },
        mcq: { chapters: { type: [mcqChapterSchema], default: [] } },
        cq: { chapters: { type: [cqChapterSchema], default: [] } }
    },
    {
        timestamps: true,
        autoIndex: serverConfig.env !== "production"
    }
);

academicSubjectReportSchema.index(
    { user_id: 1, subject_code: 1 },
    { unique: true, name: "unique_user_subject_report" }
);
academicSubjectReportSchema.index({ user_id: 1 }, { name: "user_reports_lookup" });

export const AcademicSubjectReport = mongoose.model("AcademicSubjectReport", academicSubjectReportSchema);