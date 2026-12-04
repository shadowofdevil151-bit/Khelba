import { User } from "../../models/user.model.js";
import { BattleReport } from "../../models/battleReport.model.js";
import { BATTLE_TIMEZONE } from "../battle/battle.constants.js";
import { isStreakActive } from "../../utils/streak.js";
// NEW: Badge Enrichment Imports
import { attachBadgesToUsers } from "../../utils/enrichBadges.js";
import { getUsersBadgeMap } from "../profile/badges/badge.redis.js";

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

    // NEW CODE:
    async top(limit = TOP_LIMIT) {
        const safeLimit = Math.max(1, Math.min(TOP_LIMIT, Number(limit) || TOP_LIMIT));

        // 🚀 OPTIMIZATION: Reduced multiplier from 3x to 2x.
        // In practice, <10% of users are banned, so 2x is more than sufficient.
        // This cuts unnecessary $lookup operations in half.
        const leadersRaw = await BattleReport.aggregate([
            { $match: { battle_points: { $gt: 0 } } },
            { $sort: { battle_points: -1, user_id: 1 } },
            { $limit: safeLimit * 2 }, // 🚀 Changed from safeLimit * 3
            {
                $lookup: {
                    from: User.collection.name,
                    let: { userId: "$user_id" },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$_id", "$$userId"] }, status: "ACTIVE" } },
                        { $project: { username: 1, avatar: 1 } }
                    ],
                    as: "user"
                }
            },
            { $unwind: "$user" }, // Filters out inactive users
            { $limit: safeLimit },
            {
                $project: {
                    _id: 0,
                    userId: "$user._id",
                    username: "$user.username",
                    avatarUrl: { $ifNull: ["$user.avatar.url", null] },
                    battleScore: "$battle_points"
                }
            }
        ]);

        // 2. Fetch total count separately (Much faster than $facet)
        const countResult = await BattleReport.aggregate([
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
                .select("_id username avatar")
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
                battleScore: 0
            }))
        ];

        return attachBadgesToUsers(finalLeaderboard);
    },

    async me(userId, { includeBadge = true } = {}) {
        const user = await User.findOne({ _id: userId, status: "ACTIVE" }).select("_id").lean();
        if (!user) {
            return {
                position: null,
                battleScore: 0,
                totalPlayers: 0,
                battleStats: buildLeaderboardBattleStats(null),
                badge: null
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

        // NEW: Fetch Badge Data
        const badgeMap = includeBadge ? await getUsersBadgeMap([userId]) : {};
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
    },
};