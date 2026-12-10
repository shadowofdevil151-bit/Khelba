import mongoose from "mongoose";
import { serverConfig } from "../config/env.js";

const auditLogSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { 
      type: String, 
      required: true, 
      enum: [
        "USER_BANNED", "USER_ACTIVATED", "USER_RESTRICTED", 
        "ROLE_PROMOTED", "ROLE_DEMOTED", 
        "BADGE_MANUAL_SET", "BADGE_MANUAL_REMOVED", "BADGE_EVALUATION_TRIGGERED",
        "BADGE_CACHE_REVOKED", "DATABASE_CONNECTION_RETRY"
      ],
      index: true 
    },
    targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, default: null },
    userAgent: { type: String, default: null }
  },
  {
    timestamps: true,
    autoIndex: serverConfig.env !== "production"
  }
);

auditLogSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model("AuditLog", auditLogSchema);