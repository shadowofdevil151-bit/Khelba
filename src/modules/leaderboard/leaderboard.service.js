import { User } from "../../models/user.model.js";
import { BattleReport } from "../../models/battleReport.model.js";
import { BATTLE_TIMEZONE } from "../battle/battle.constants.js";
import { isStreakActive } from "../../utils/streak.js";
import { attachBadgesToUsers } from "../../utils/enrichBadges.js";
import { getUsersBadgeMap } from "../profile/badges/badge.redis.js";
import { CacheService } from "../../services/cache.service.js";
import { CACHE_KEYS, CACHE_TTL } from "../../constants/cache.constants.js";

const TOP_LIMIT = 10;
const countValue = (value) => Math.max(0, Number(value) || 0);

export const buildLeaderboardBattleStats = (report) => {
    const answeredQuestions = countValue(report?.performance?.answered_questions);
    const correctAnswers = countValue(report?.performance?.correct_answers);
    return {
        totalBattles: countValue(report?.battle_count?.total),
        wins: countValue(report?.battle_count?.win),
        losses: countValue(report?.battle_count?.losses),
        draws: countValue(report?.battle_count?.draw),
        answeredQuestions,
        correctAnswers,
        wrongAnswers: countValue(report?.performance?.wrong_answers),
        accuracy: answeredQuestions
            ? Math.round((correctAnswers / answeredQuestions) * 10000) / 100
            : 0
    };
};

export const LeaderboardService = {
    async dashboard(userId) {
        const [entries, mine] = await Promise.all([
            LeaderboardService.top(5),
            LeaderboardService.me(userId)
        ]);
        return { entries, mine };
    },

    async top(limit = TOP_LIMIT) {
        const safeLimit = Math.max(1, Math.min(TOP_LIMIT, Number(limit) || TOP_LIMIT));
        
        return CacheService.cachedReadThrough(
            CACHE_KEYS.LEADERBOARD_TOP(safeLimit),
            CACHE_TTL.LEADERBOARD_TOP,
            async () => {
                // 🚀 FIX: Run both lightweight aggregates in parallel to completely avoid the $facet 100MB memory limit trap.
                const [leadersRaw, countResult] = await Promise.all([
                    BattleReport.aggregate([
                        { $match: { battle_points: { $gt: 0 } } },
                        { $sort: { battle_points: -1, user_id: 1 } },
                        { $limit: safeLimit * 2 },
                        {
                            $lookup: {
                                from: User.collection.name,
                                let: { userId: "$user_id" },
                                pipeline: [
                                    { $match: { $expr: { $eq: ["$_id", "$$userId"] }, status: "ACTIVE" } },
                                    { $project: { username: 1, avatar: 1, avatarDisplay: 1, badgeAuraEnabled: 1, academicLevel: 1, completedChaptersCount: 1 } }
                                ],
                                as: "user"
                            }
                        },
                        { $unwind: "$user" },
                        { $limit: safeLimit },
                        {
                            $project: {
                                _id: 0,
                                userId: "$user._id",
                                username: "$user.username",
                                avatarUrl: { $ifNull: ["$user.avatar.url", null] },
                                avatarDisplay: { $ifNull: ["$user.avatarDisplay", "profile"] },
                                badgeAuraEnabled: { $ne: ["$user.badgeAuraEnabled", false] },
                                academicLevel: { $ifNull: ["$user.academicLevel", "ROOKIE"] },
                                completedChaptersCount: { $ifNull: ["$user.completedChaptersCount", 0] },
                                battleScore: "$battle_points"
                            }
                        }
                    ]),
                    BattleReport.aggregate([
                        { $match: { battle_points: { $gt: 0 } } },
                        {
                            $lookup: {
                                from: User.collection.name,
                                let: { userId: "$user_id" },
                                pipeline: [
                                    { $match: { $expr: { $eq: ["$_id", "$$userId"] }, status: "ACTIVE" } },
                                    { $project: { _id: 1 } }
                                ],
                                as: "user"
                            }
                        },
                        { $unwind: "$user" },
                        { $count: "total" }
                    ])
                ]);

                const positiveCount = countResult[0]?.total || 0;

                const leaders = leadersRaw.map((entry, index) => ({
                    ...entry,
                    userId: String(entry.userId),
                    position: index + 1,
                    battleScore: Number(entry.battleScore) || 0
                }));

                const zeroUsers = leaders.length < safeLimit
                    ? await User.find({
                        status: "ACTIVE",
                        _id: { $nin: leaders.map((entry) => entry.userId) }
                    })
                        .select("_id username avatar avatarDisplay badgeAuraEnabled academicLevel completedChaptersCount")
                        .sort({ _id: 1 })
                        .limit(safeLimit - leaders.length)
                        .lean()
                    : [];

                const finalLeaderboard = [
                    ...leaders,
                    ...zeroUsers.map((user, index) => ({
                        position: positiveCount + index + 1,
                        userId: String(user._id),
                        username: user.username,
                        avatarUrl: user.avatar?.url || null,
                        avatarDisplay: user.avatarDisplay || "profile",
                        badgeAuraEnabled: user.badgeAuraEnabled !== false,
                        academicLevel: user.academicLevel || "ROOKIE",
                        completedChaptersCount: user.completedChaptersCount || 0,
                        battleScore: 0
                    }))
                ];

                return attachBadgesToUsers(finalLeaderboard);
            }
        );
    },

    async me(userId, { includeBadge = true } = {}) {
        return CacheService.cachedReadThrough(
            CACHE_KEYS.LEADERBOARD_ME(userId),
            CACHE_TTL.LEADERBOARD_ME,
            async () => {
                const user = await User.findOne({ _id: userId, status: "ACTIVE" }).select("_id").lean();
                if (!user) {
                    return {
                        position: null,
                        battleScore: 0,
                        totalPlayers: 0,
                        battleStats: buildLeaderboardBattleStats(null),
                        badge: { hasBadge: false, code: null } // Ensure consistent shape even on miss
                    };
                }
                const [totalPlayers, report] = await Promise.all([
                    User.countDocuments({ status: "ACTIVE" }),
                    BattleReport.findOne({ user_id: userId })
                        .select("battle_points battle_count performance streak")
                        .lean()
                ]);
                const score = Number(report?.battle_points || 0);
                const [positionResult] = await BattleReport.aggregate([
                    { $match: { battle_points: { $gt: score } } },
                    {
                        $lookup: {
                            from: User.collection.name,
                            localField: "user_id",
                            foreignField: "_id",
                            as: "user"
                        }
                    },
                    { $unwind: "$user" },
                    { $match: { "user.status": "ACTIVE" } },
                    { $count: "total" }
                ]);
                const positionAbove = positionResult?.total || 0;
                const timezone = report?.streak?.timezone || BATTLE_TIMEZONE;
                const lastMatchDate = report?.streak?.lastMatchDate;
                const currentStreak = isStreakActive(report?.streak, new Date(), timezone)
                    ? Number(report?.streak?.currentStreak || 0)
                    : 0;
                
                // IMPORTANT: ALWAYS compute the badge to keep cached object shape consistent
                // regardless of the `includeBadge` caller argument, preventing key-collision bugs.
                const badgeMap = await getUsersBadgeMap([userId]);
                const badgeData = badgeMap[String(userId)];
                const badgePayload = badgeData || { hasBadge: false, code: null };
                
                return {
                    position: positionAbove + 1,
                    battleScore: score,
                    totalPlayers,
                    currentStreak,
                    longestStreak: Number(report?.streak?.longest_streak || 0),
                    lastMatchDate: lastMatchDate || null,
                    timezone,
                    battleStats: buildLeaderboardBattleStats(report),
                    badge: badgePayload
                };
            }
        );
    },
};