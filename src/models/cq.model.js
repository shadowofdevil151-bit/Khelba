import mongoose from "mongoose";

const { Schema } = mongoose;

const imageSchema = new Schema(
  {
    url: { type: String, default: null, trim: true },
    public_id: { type: String, default: null, trim: true }
  },
  { _id: false }
);

const verificationSchema = new Schema(
  {
    status: {
      type: String,
      enum: ["unverified", "verified", "flagged", "rejected"],
      default: "unverified",
      index: true
    },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },
    note: { type: String, default: null, trim: true }
  },
  { _id: false }
);

const questionSchema = new Schema(
  {
    // Original exam/source metadata.
    board: { type: String, default: null, trim: true, uppercase: true },
    college: { type: String, default: null, trim: true },
    year: { type: Number, default: null, min: 1900, max: 2200 },
    exam_session: { type: String, default: null, trim: true, uppercase: true },
    paper: { type: String, default: null, trim: true },

    // IMPORTANT: exam_id should be identical for every CQ belonging to the same
    // actual question paper. Example:
    // RAJSHAHI|2024|HSC-254|1ST|REGULAR
    // The detector falls back to board/college + year + subject + paper + session
    // when exam_id is absent, but an explicit exam_id is the most reliable option.
    exam_id: { type: String, default: null, trim: true },
    source_url: { type: String, default: null, trim: true },

    question_number: { type: String, required: true, trim: true },
    context: { type: String, default: null },

    // Your source JSON examples contain an array: ["ক. ...", "খ. ...", ...].
    // Store every sub-question separately and in order. Mongoose will also cast
    // a legacy single string into a one-element array in normal document creation.
    questions: {
      type: [{ type: String, trim: true }],
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: "A CQ must contain at least one question/sub-question."
      }
    },

    has_image: { type: Boolean, default: false },
    image: { type: imageSchema, default: () => ({}) },

    subject_code: { type: String, required: true, trim: true, uppercase: true },
    subject_name: { type: String, default: null, trim: true },
    education_level: { type: String, enum: ["SSC", "HSC", "OTHER", null], default: null },
    chapter: { type: Number, required: true, min: 0 },

    // Answers can be absent. When present, keys are usually ক/খ/গ/ঘ.
    answers: {
      type: Map,
      of: String,
      default: null
    },

    // ------------------------------------------------------------------
    // Practice-pattern classification produced by cq_unique_detector.py
    // ------------------------------------------------------------------
    // unique=true means this CQ is the chosen representative of its pattern.
    unique: { type: Boolean, default: false },

    // most_frequent=true is only set on a representative (unique=true) whose
    // practice pattern ranks in the chapter's frequent-pattern group.
    most_frequent: { type: Boolean, default: false },

    practice_priority: {
      type: String,
      enum: [
        "most_frequent_unique",
        "unique",
        "additional_practice",
        "pending_review"
      ],
      default: "pending_review",
      index: true
    },

    practice_pattern_id: { type: String, default: null, trim: true },
    practice_pattern_label: { type: String, default: null, trim: true },
    practice_pattern_signature: { type: String, default: null, trim: true },
    practice_pattern_size: { type: Number, default: null, min: 1 },
    practice_representative_id: {
      type: Schema.Types.ObjectId,
      ref: "Cq",
      default: null
    },

    // Frequency metrics are separate from unique. They describe the whole
    // practice pattern and are copied to each member for easy filtering/display.
    // frequency_count uses frequency_basis; both raw counts are also retained.
    frequency_count: { type: Number, default: null, min: 0 },
    frequency_record_count: { type: Number, default: null, min: 0 },
    frequency_exam_count: { type: Number, default: null, min: 0 },
    frequency_rank: { type: Number, default: null, min: 1 },
    frequency_rate_percent: { type: Number, default: null, min: 0, max: 100 },
    frequency_basis: {
      type: String,
      enum: ["distinct_exam_papers", "cq_record_count", null],
      default: null
    },
    frequency_group_size: { type: Number, default: null, min: 1 },
    frequency_representative_id: {
      type: Schema.Types.ObjectId,
      ref: "Cq",
      default: null
    },
    frequency_topic: { type: String, default: null, trim: true },

    classification_status: {
      type: String,
      enum: ["pending", "complete", "incomplete"],
      default: "pending",
      index: true
    },
    classification_version: { type: String, default: null, trim: true },
    classified_at: { type: Date, default: null },

    // --- Verification tracking ---
    verification: {
      type: verificationSchema,
      default: () => ({})
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, flattenMaps: true },
    toObject: { virtuals: true, flattenMaps: true }
  }
);

// ---------------------------------------------------------------------------
// If no explicit exam_id is supplied, build a consistent fallback from
// source + year + subject + paper + session. For multi-shift/multiple papers,
// always populate paper/exam_session (or provide a manually assigned exam_id).
questionSchema.pre("validate", function (next) {
  if (!this.exam_id && this.year && this.subject_code && (this.board || this.college)) {
    const source = this.board
      ? `BOARD:${String(this.board).trim().toUpperCase()}`
      : `COLLEGE:${String(this.college).trim()}`;
    const paper = this.paper ? String(this.paper).trim().toUpperCase() : "UNSPECIFIED_PAPER";
    const session = this.exam_session
      ? String(this.exam_session).trim().toUpperCase()
      : "UNSPECIFIED_SESSION";
    this.exam_id = [source, this.year, this.subject_code, paper, session].join("|");
  }
  next();
});

// PERFORMANCE INDEXES
// ---------------------------------------------------------------------------

// Core chapter retrieval.
questionSchema.index({ subject_code: 1, chapter: 1, _id: 1 });

// Student practice modes: frequent representatives, all representatives,
// and the remaining additional-practice questions.
questionSchema.index(
  { subject_code: 1, chapter: 1, frequency_rank: 1 },
  {
    name: "chapter_frequent_representatives",
    partialFilterExpression: { unique: true, most_frequent: true }
  }
);
questionSchema.index(
  { subject_code: 1, chapter: 1, _id: 1 },
  {
    name: "chapter_unique_representatives",
    partialFilterExpression: { unique: true }
  }
);
questionSchema.index(
  { subject_code: 1, chapter: 1, practice_priority: 1, _id: 1 },
  { name: "chapter_practice_priority" }
);

// Frequency source and admin filtering.
questionSchema.index(
  { exam_id: 1 },
  { name: "exam_paper_lookup", partialFilterExpression: { exam_id: { $type: "string" } } }
);
questionSchema.index({ board: 1, year: 1, subject_code: 1, paper: 1, exam_session: 1 });
questionSchema.index({ college: 1, year: 1, subject_code: 1, paper: 1, exam_session: 1 });
questionSchema.index({ subject_code: 1, year: 1, question_number: 1 });

// Verification backlog.
questionSchema.index(
  { "verification.status": 1, subject_code: 1, chapter: 1 },
  { name: "unverified_cq_backlog", partialFilterExpression: { "verification.status": "unverified" } }
);

// Search actual schema fields (the previous index referenced question,
// sub_question and options, which are not present in this schema).
questionSchema.index(
  { questions: "text", context: "text" },
  {
    weights: { questions: 10, context: 3 },
    name: "CqTextSearch"
  }
);

export const Cq = mongoose.model("Cq", questionSchema);
