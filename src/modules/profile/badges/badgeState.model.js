import mongoose from "mongoose";
import { EVALUATION_METRICS } from "./badge.config.js";

const holderEntrySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    rank: {
      type: Number,
      required: true,
      min: 1,
    },
    metricValue: {
      type: Number,
      required: true,
      default: 0,
    },
    sampleSize: {
      type: Number,
      default: null,
    },
    assignedDateKey: {
      type: String,
      required: true,
    },
    assignedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);

const previousHolderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    dethronedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    metricValue: {
      type: Number,
      default: 0,
    },
    heldFromDateKey: {
      type: String,
      default: null,
    },
    lostOnDateKey: {
      type: String,
      required: true,
    },
    lostAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);

const badgeStateSchema = new mongoose.Schema(
  {
    badgeSlug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    maxHolders: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    evaluationMetric: {
      type: String,
      required: true,
      enum: Object.values(EVALUATION_METRICS),
    },
    evaluationProcess: {
      type: String,
      default: "",
    },
    holders: {
      type: [holderEntrySchema],
      default: [],
    },
    previousHolders: {
      type: [previousHolderSchema],
      default: [],
    },
    lastEvaluatedDateKey: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

badgeStateSchema.index({ "holders.userId": 1 });

export const BadgeState = mongoose.model("BadgeState", badgeStateSchema);