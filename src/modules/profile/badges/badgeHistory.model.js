import mongoose from "mongoose";

const badgeHistorySchema = new mongoose.Schema(
  {
    badgeSlug: {
      type: String,
      required: true,
      index: true,
    },
    dateKey: {
      type: String, // "YYYY-MM-DD" in Asia/Dhaka
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      enum: ["AWARDED", "DETHRONED", "VACATED", "MANUAL_SET", "MANUAL_REMOVED"],
    },
    toUserIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    fromUserIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    metricSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null, // e.g. { metricValue: 92.5, sampleSize: 50 }
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

badgeHistorySchema.index({ badgeSlug: 1, createdAt: -1 });

export const BadgeHistory = mongoose.model("BadgeHistory", badgeHistorySchema);