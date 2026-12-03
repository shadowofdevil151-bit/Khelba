import mongoose from "mongoose";
// UPDATED: Import the specific MCQ connection
import { mcqConnection } from "../config/db.js";

// Graceful fallback: If MCQ DB is not configured, use the Main DB connection 
// to prevent startup crashes.
const connection = mcqConnection || mongoose;

const questionSchema = new mongoose.Schema(
    {
        board: { type: String, default: null, uppercase: true },
        college: { type: String, default: null, uppercase: true },
        year: { type: Number, default: null },
        question_number: { type: String, required: true },
        context: { type: String, default: null },
        question: { type: String, required: true },
        options: {
            type: [String],
            required: true,
            validate: {
                validator: (v) => Array.isArray(v) && v.length > 0,
                message: "Options must contain at least one string option."
            }
        },
        sub_statements: { type: [String], default: undefined },
        sub_question: { type: String, default: null },
        has_image: { type: Boolean, default: false },
        image: {
            url: { type: String, default: null },
            public_id: { type: String, default: null }
        },
        subject_code: { type: String, required: true },
        chapter: { type: Number, required: true },
        answer: { type: String, required: true }, // Expecting: "ক", "খ", "গ", or "ঘ"
        // --- Verification tracking ---
        verification: {
            status: {
                type: String,
                enum: ["unverified", "verified", "flagged", "rejected"],
                default: "unverified"
            },
            verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
            verifiedAt: { type: Date, default: null },
            note: { type: String, default: null }
        },
        explanation:{
            type: String,
            default:null
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);

// ==========================================
//           PERFORMANCE INDEXES             
// ==========================================
// Primary query read path for battle logic loops
questionSchema.index({ subject_code: 1, chapter: 1 });

// CRITICAL: Bind strictly to the MCQ DB connection
export const Mcq = connection.model("Mcq", questionSchema);