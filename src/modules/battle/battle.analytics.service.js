import { BattleHistory } from "../../models/battleHistory.model.js";
import { User } from "../../models/user.model.js";
import { LeaderboardService } from "../leaderboard/leaderboard.service.js";
import { attachBadgesToUsers } from "../../utils/enrichBadges.js";
import { mapBattleAnalyticsHistory } from "./battle.analytics.mapper.js";
import { CacheService } from "../../services/cache.service.js";
import { CACHE_KEYS, CACHE_TTL } from "../../constants/cache.constants.js";

const HISTORY_LIMIT = 10;
const toId = (value) => value?.toString?.() || String(value || "");

export const BattleAnalyticsService = {
    async getForUser(userId) {
        return CacheService.cachedReadThrough(
            CACHE_KEYS.BATTLE_ANALYTICS(userId),
            CACHE_TTL.BATTLE_ANALYTICS,
            async () => {
                const userKey = toId(userId);
                const [leaderboard, history] = await Promise.all([
                    LeaderboardService.me(userKey, { includeBadge: false }),
                    BattleHistory.find({ players: userId })
                        .select("battleId subject_code chapter players scores winner player_results botuserid isBot isForfeit finalizedAt createdAt")
                        .sort({ createdAt: -1 })
                        .limit(HISTORY_LIMIT)
                        .lean()
                ]);
                const opponentIds = [...new Set(history
                    .flatMap((match) => match.players || [])
                    .map(toId)
                    .filter((id) => id && id !== userKey))];
                const opponents = opponentIds.length
                    ? await User.find({ _id: { $in: opponentIds }, status: "ACTIVE" })
                        .select("_id username avatar avatarDisplay badgeAuraEnabled")
                        .lean()
                    : [];
                const opponentsWithBadges = await attachBadgesToUsers(opponents);
                return {
                    summary: {
                        position: leaderboard.position,
                        totalPlayers: leaderboard.totalPlayers,
                        battleScore: leaderboard.battleScore,
                        currentStreak: leaderboard.currentStreak || 0,
                        battleStats: leaderboard.battleStats
                    },
                    history: mapBattleAnalyticsHistory(history, userKey, opponentsWithBadges)
                };
            }
        );
    }
};