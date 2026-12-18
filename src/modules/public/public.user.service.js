// src/modules/public/public.user.service.js
import mongoose from "mongoose";
import { User } from "../../models/user.model.js";
import { BattleReport } from "../../models/battleReport.model.js";
import { BattleHistory } from "../../models/battleHistory.model.js";
import { AcademicSubjectReport } from "../../models/academicSubjectReport.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { attachBadgesToUser, attachBadgesToUsers } from "../../utils/enrichBadges.js";
import { getUsersBadgeMap } from "../profile/badges/badge.redis.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const PublicUserService = {
    async search(username) {
        if (typeof username !== "string" || !username.trim()) {
            throw new ApiError(400, "Username search text is required.");
        }
        const search = username.trim().toLowerCase();
        if (search.length > 50) throw new ApiError(400, "Username search text is too long.");

        const users = await User.find({
            status: "ACTIVE",
            username: { $regex: `^${escapeRegex(search)}` }
        })
            .select("_id username avatar avatarDisplay badgeAuraEnabled academicLevel completedChaptersCount")
            .sort({ username: 1 })
            .limit(20)
            .lean();

        const enriched = await attachBadgesToUsers(users);
        return enriched.map(u => ({
            _id: u._id,
            username: u.username,
            avatar: u.avatar,
            badge: u.badge,
            badgeInfo: u.badgeInfo,
            auraEnabled: u.badgeAuraEnabled !== false,
            academicLevel: u.academicLevel || "ROOKIE",
            completedChaptersCount: u.completedChaptersCount || 0
        }));
    },

    async getProfile(userId) {
        if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, "User id is invalid.");

        const user = await User.findOne({ _id: userId, status: "ACTIVE" })
            .select("_id username avatar avatarDisplay badgeAuraEnabled profile createdAt academicLevel completedChaptersCount")
            .lean();

        if (!user) throw new ApiError(404, "User not found.");

        const [badgeMap, report, recentBattles, subjectReports] = await Promise.all([
            getUsersBadgeMap([userId]),
            BattleReport.findOne({ user_id: userId }).select("battle_points battle_count performance streak").lean(),
            BattleHistory.find({ players: userId })
                .sort({ createdAt: -1 })
                .limit(5)
                .select("battleId subject_code chapter winner scores finalizedAt isBot")
                .lean(),
            AcademicSubjectReport.find({ user_id: userId })
                .select("subject_code mcq.chapters cq.chapters")
                .lean()
        ]);

        const subjectStrength = subjectReports.map(rep => {
            let totalQ = 0, completedQ = 0;
            for (const ch of rep.mcq?.chapters || []) {
                totalQ += ch.total_questions || 0;
                completedQ += ch.right_pool?.length || 0;
            }
            return {
                subject_code: rep.subject_code,
                completion_percentage: totalQ > 0 ? Math.round((completedQ / totalQ) * 100) : 0
            };
        });

        const finalUser = {
            _id: user._id,
            username: user.username,
            avatar: user.avatar,
            profile: user.profile,
            auraEnabled: user.badgeAuraEnabled !== false,
            academicLevel: user.academicLevel || "ROOKIE",
            completedChaptersCount: user.completedChaptersCount || 0,
            stats: report ? {
                battle_points: Number(report.battle_points || 0),
                battle_count: report.battle_count || {},
                performance: {
                    answered_questions: Number(report.performance?.answered_questions || 0),
                    correct_answers: Number(report.performance?.correct_answers || 0),
                    wrong_answers: Number(report.performance?.wrong_answers || 0),
                    accuracy: Number(report.performance?.accuracy || 0)
                },
                streak: report.streak || {}
            } : {},
            subjectStrength,
            recentBattles: recentBattles.map(b => ({
                battleId: b.battleId,
                subject_code: b.subject_code,
                chapter: b.chapter,
                winner: b.winner,
                scores: b.scores instanceof Map ? Object.fromEntries(b.scores) : b.scores,
                finalizedAt: b.finalizedAt,
                isBot: b.isBot
            }))
        };

        const enriched = attachBadgesToUser(finalUser, badgeMap);

        return {
            _id: enriched._id,
            username: enriched.username,
            avatar: enriched.avatar,
            profile: enriched.profile,
            badge: enriched.badge,
            badgeInfo: enriched.badgeInfo,
            auraEnabled: enriched.auraEnabled,
            academicLevel: enriched.academicLevel,
            completedChaptersCount: enriched.completedChaptersCount,
            stats: enriched.stats,
            subjectStrength: enriched.subjectStrength,
            recentBattles: enriched.recentBattles
        };
    }
};