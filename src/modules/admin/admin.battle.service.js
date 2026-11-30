import { redis } from "../../config/redis.js";
import { BATTLE_KEYS } from "../battle/battle.redis.js";
import { AppLogger } from "../../utils/logger.js";

export const AdminBattleService = {
    async getActiveBattles() {
        const battles = [];
        let cursor = "0";

        // Safely scan Redis for active battle payloads without blocking
        do {
            const reply = await redis.scan(cursor, "MATCH", "battle:*:payload", "COUNT", 100);
            cursor = reply[0];
            const keys = reply[1];

            for (const key of keys) {
                try {
                    const raw = await redis.get(key);
                    if (!raw) continue;
                    const state = JSON.parse(raw);
                    battles.push({
                        battleId: state.battleId,
                        phase: state.phase,
                        players: state.players,
                        isBot: state.isBot,
                        isFriendBattle: state.isFriendBattle,
                        currentIndex: state.current_index,
                        totalQuestions: state.total_questions
                    });
                } catch (e) {
                    AppLogger.warn("Failed to parse active battle state in admin scan", { key });
                }
            }
        } while (cursor !== "0");

        return battles;
    },

    async forceCancelBattle(battleId) {
        const payloadKey = `battle:${battleId}:payload`;
        const raw = await redis.get(payloadKey);
        if (!raw) return { cancelled: false, reason: "Battle not found or already finished." };

        let state;
        try { state = JSON.parse(raw); } catch { return { cancelled: false, reason: "Corrupt state." }; }

        // 1. Mark as cancelled so any pending worker jobs abort
        await redis.set(`battle:${battleId}:cancelled`, "admin_force_cancel", "EX", 60);

        // 2. Clear player locks so they can queue again
        for (const playerId of state.players) {
            await redis.del(BATTLE_KEYS.inBattle(playerId));
            await redis.del(BATTLE_KEYS.forfeitJob(playerId));
        }

        // 3. Wipe the battle state
        await redis.del(payloadKey);

        return { cancelled: true, battleId };
    },

    async clearUserBattleLock(userId) {
        const keys = [
            BATTLE_KEYS.inBattle(userId),
            BATTLE_KEYS.waiting(userId),
            BATTLE_KEYS.searchRequest(userId),
            BATTLE_KEYS.socket(userId),
            BATTLE_KEYS.socketLock(userId),
            BATTLE_KEYS.profile(userId),
            BATTLE_KEYS.forfeitJob(userId),
            BATTLE_KEYS.matchupWithBotJob(userId),
            BATTLE_KEYS.noOpponentJob(userId)
        ];
        const deleted = await redis.del(...keys);
        return { userId, clearedKeys: deleted };
    }
};