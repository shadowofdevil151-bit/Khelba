import { redis } from "../../config/redis.js";
import { BATTLE_KEYS } from "../battle/battle.redis.js";
import { AppLogger } from "../../utils/logger.js";

export const AdminBattleService = {
    async getActiveBattles() {
        // 🚀 OPTIMIZATION: Replaced O(N) keyspace SCAN with O(1) SET lookup.
        // We now maintain a dedicated Redis SET of active battle IDs.
        const battleIds = await redis.smembers("battle:active:ids");
        if (battleIds.length === 0) return [];

        // Fetch all payloads in a single MGET command (1 network trip)
        const payloadKeys = battleIds.map((id) => `battle:${id}:payload`);
        const rawBatch = await redis.mget(payloadKeys);

        const staleIds = [];
        const battles = [];

        for (let i = 0; i < battleIds.length; i++) {
            const raw = rawBatch[i];
            if (!raw) {
                staleIds.push(battleIds[i]);
                continue;
            }
            try {
                const state = JSON.parse(raw);
                // Safety check: If the battle is finalized but somehow still in the SET, clean it up
                if (state.phase === "finalized" || state.phase === "finalizing") {
                    staleIds.push(battleIds[i]);
                    continue;
                }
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
                AppLogger.warn("Failed to parse active battle state in admin fetch", { battleId: battleIds[i] });
            }
        }

        // 🚀 OPTIMIZATION: Batch cleanup any stale IDs that expired or were missed
        if (staleIds.length > 0) {
            await redis.srem("battle:active:ids", ...staleIds);
        }

        return battles;
    },

    async forceCancelBattle(battleId) {
        const payloadKey = `battle:${battleId}:payload`;
        const raw = await redis.get(payloadKey);

        if (!raw) {
            await redis.srem("battle:active:ids", battleId);
            return { cancelled: false, reason: "Battle not found or already finished." };
        }

        let state;
        try {
            state = JSON.parse(raw);
        } catch {
            await redis.srem("battle:active:ids", battleId);
            return { cancelled: false, reason: "Corrupt state." };
        }

        // 1. Mark as cancelled so any pending worker jobs abort
        await redis.set(`battle:${battleId}:cancelled`, "admin_force_cancel", "EX", 60);

        // 2. Clear player locks so they can queue again
        for (const playerId of state.players) {
            await redis.del(BATTLE_KEYS.inBattle(playerId));
            await redis.del(BATTLE_KEYS.forfeitJob(playerId));
        }

        // 3. Wipe the battle state and remove from active index
        await redis.del(payloadKey);
        await redis.srem("battle:active:ids", battleId);

        return { cancelled: true, battleId };
    },

    // ... (keep clearUserBattleLock exactly as it is) ...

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