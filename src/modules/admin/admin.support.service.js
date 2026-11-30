// src/modules/admin/admin.support.service.js
import mongoose from "mongoose";
import { User } from "../../models/user.model.js";
import { BattleReport } from "../../models/battleReport.model.js";
import { BattleHistory } from "../../models/battleHistory.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { getUserBadges } from "../profile/badges/badge.redis.js";

export const AdminSupportService = {
  async getUserSupportData(userId) {
    if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, "Invalid user ID.");
    
    const [user, report, badges, recentBattles] = await Promise.all([
      User.findById(userId).select("-password").lean(),
      BattleReport.findOne({ user_id: userId }).lean(),
      getUserBadges(userId),
      BattleHistory.find({ players: userId })
        .sort({ createdAt: -1 })
        .limit(10)
        .select("battleId subject_code chapter winner scores finalizedAt isBot")
        .lean()
    ]);

    if (!user) throw new ApiError(404, "User not found.");

    return { user, battleReport: report, badges, recentBattles };
  }
};