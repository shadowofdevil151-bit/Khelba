import { AppLogger } from "../../utils/logger.js";
import { BATTLE_EVENTS, BATTLE_TTL_SECONDS } from "./battle.constants.js";
import { scheduleNextQuestion } from "./battle.jobs.js";
import { recordBattleAnswer } from "./battle.answers.js";
import { getBattleNamespace } from "../../socket/index.js";

export const submitBattleAnswer = async (submission) => {
    const result = await recordBattleAnswer(submission);
    const { battleId, userId, questionIndex } = submission;

    if (!result.duplicate && result.answeredCount === result.playerCount) {
        try {
            await scheduleNextQuestion(
                battleId,
                questionIndex,
                BATTLE_TTL_SECONDS.ROUND_TURN_DELAY * 1000
            );
        } catch (error) {
            AppLogger.error("Could not schedule next battle question; round timeout will recover", error, {
                component: "battle-rounds",
                battleId,
                questionIndex
            });
        }
    }

    // 🚀 OPTIMIZATION: Removed the redundant redis.get(payload) + JSON.parse.
    // We only ever needed `state.players` here, and the answer script now
    // returns it atomically alongside the write.
    const players = Array.isArray(result.meta?.players) ? result.meta.players : null;
    if (players) {
        try {
            const namespace = getBattleNamespace();
            for (const playerId of players) {
                namespace.to(playerId).emit(BATTLE_EVENTS.PLAYER_ANSWERED, {
                    userId,
                    question_index: questionIndex,
                    ...(playerId !== userId ? { correct: result.correct } : {})
                });
            }
        } catch (error) {
            AppLogger.error("Answer was recorded but its acknowledgement event failed", error, {
                component: "battle-rounds",
                battleId,
                userId,
                questionIndex
            });
        }
    }

    // 🐛 BUG FIX: correctAnswer + duplicate were always undefined/false in the
    // socket ack because this function never forwarded them.
    return {
        accepted: true,
        correct: result.correct,
        correctAnswer: result.correctAnswer,
        duplicate: result.duplicate === true
    };
};