// src/modules/battle/battle.bot-seeder.js

import { BATTLE_BOTS_CONFIG, BOT_IDS } from "./battle.bots.config.js";
import { User } from "../../models/user.model.js";
import { BattleReport } from "../../models/battleReport.model.js";
import { BattleHistory } from "../../models/battleHistory.model.js";
import { AppLogger } from "../../utils/logger.js";
import { BATTLE_BOT_POOL_KEY } from "./battle.constants.js";
import { runDailyBadgeEvaluation } from "../profile/badges/badge.cron.js";

const SYNC_BOT_POOL_SCRIPT = `
redis.call('DEL', KEYS[1])
local available = 0
for index, botId in ipairs(ARGV) do
    if redis.call('EXISTS', KEYS[index + 1]) == 0 then
        available = available + redis.call('SADD', KEYS[1], botId)
    end
end
return available
`;

export async function seedBattleBots({ userModel = User, redisClient } = {}) {
    if (!userModel || !redisClient || typeof redisClient.eval !== "function") {
        throw new TypeError("Battle bot seeding requires a user model and Redis client.");
    }

    AppLogger.info("Starting realistic battle bot seeding...");

    // 1. Check existing bots to ensure idempotency
    const existingUsers = await userModel.find({ _id: { $in: BOT_IDS } }).lean();
    const existingIds = new Set(existingUsers.map(u => u._id.toString()));
    const usersToCreate = BATTLE_BOTS_CONFIG.filter(bot => !existingIds.has(bot._id));

    if (usersToCreate.length > 0) {
        AppLogger.info(`Creating ${usersToCreate.length} new battle bots...`);
        await Promise.all(usersToCreate.map(bot => userModel.create({
            _id: bot._id,
            username: bot.username,
            email: bot.email,
            password: "BotPassword123!",
            provider: "LOCAL",
            role: "MEMBER",
            tier: "FREE",
            isEmailVerified: true,
            status: "ACTIVE",
            profile: bot.profile,
            avatar: {
                publicId: "bot_avatar",
                url: bot.avatar,
                mimeType: "image/jpeg"
            },
            academicLevel: bot.targetStats.academicLevel,
            completedChaptersCount: bot.targetStats.academicLevel === "DRAGON" ? 100 : (bot.targetStats.academicLevel === "WOLF" ? 60 : 10)
        })));
    }

    // 2. Generate Fake BattleReports for realistic analytics
    AppLogger.info("Syncing battle reports and analytics for bots...");
    for (const bot of BATTLE_BOTS_CONFIG) {
        const points = bot.targetStats.points;
        const wins = Math.max(1, Math.floor(points / 15));
        const totalBattles = Math.floor(wins * 1.5);
        const losses = totalBattles - wins;

        // 🚀 UPDATED: Math now reflects 15 questions per battle
        const answeredQuestions = totalBattles * 15;

        // 🎯 SPECIAL CASE: Bot 2 (nusrat_jahan) is the DeadEye. Give her 96% accuracy.
        const isDeadEyeBot = bot._id === "65a1b2c3d4e5f6a7b8c9d0e2";
        const accuracy = isDeadEyeBot ? 96.00 : 75.00;
        const correctAnswers = Math.floor(answeredQuestions * (accuracy / 100));

        await BattleReport.updateOne(
            { user_id: bot._id },
            {
                $setOnInsert: {
                    user_id: bot._id,
                    battle_count: {
                        total: totalBattles,
                        win: wins,
                        losses: losses,
                        draw: 0
                    },
                    battle_points: points,
                    performance: {
                        answered_questions: answeredQuestions,
                        correct_answers: correctAnswers,
                        wrong_answers: answeredQuestions - correctAnswers,
                        timed_out_answers: 0,
                        total_answer_time: totalBattles * 450, // ~7.5 mins per 15-question battle avg
                        accuracy: accuracy
                    },
                    streak: {
                        currentStreak: points > 1000 ? 5 : 0,
                        longest_streak: points > 1000 ? 8 : 0,
                        lastMatchDate: new Date().toISOString().split('T')[0],
                        timezone: "Asia/Dhaka"
                    }
                }
            },
            { upsert: true }
        );
    }

    // 3. Generate Fake BattleHistory for the "Killer" Bot (Bot 4) to earn the BUTCHER badge
    const killerBotId = "65a1b2c3d4e5f6a7b8c9d0e4"; // viper_tanvir
    const otherBotIds = BOT_IDS.filter(id => id !== killerBotId);

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const existingKillerHistory = await BattleHistory.find({
        winner: killerBotId,
        createdAt: { $gte: sevenDaysAgo },
        isBot: false
    }).lean();

    const defeatedUserIds = new Set(
        existingKillerHistory.map(h => h.players.find(p => p.toString() !== killerBotId))
    );

    if (defeatedUserIds.size < 15) {
        AppLogger.info("Generating fake BattleHistory for Killer bot to secure BUTCHER badge...");
        const historyToCreate = [];
        const usersToDefeat = otherBotIds.slice(0, 15);

        for (let i = 0; i < usersToDefeat.length; i++) {
            const opponentId = usersToDefeat[i];
            const daysAgo = Math.floor(Math.random() * 6);
            const battleDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

            historyToCreate.push({
                battleId: `fake-history-${killerBotId}-${opponentId}-${i}`,
                subject_code: "HSC-174",
                chapter: 1,
                questions: [],
                players: [killerBotId, opponentId],
                scores: { [killerBotId]: 12, [opponentId]: 6 }, // 🚀 UPDATED: Score out of 15
                players_answers: { [killerBotId]: {}, [opponentId]: {} },
                winner: killerBotId,
                players_answers_durations: { [killerBotId]: {}, [opponentId]: {} },
                player_results: {
                    // 🚀 UPDATED: Results now reflect 15 questions
                    [killerBotId]: { correctAnswers: 12, wrongAnswers: 3, answeredQuestions: 15, accuracy: 80 },
                    [opponentId]: { correctAnswers: 6, wrongAnswers: 9, answeredQuestions: 15, accuracy: 40 }
                },
                botuserid: null,
                isBot: false,
                isForfeit: false,
                finalizedAt: battleDate,
                createdAt: battleDate,
                updatedAt: battleDate
            });
        }

        await BattleHistory.insertMany(historyToCreate, { ordered: false });
    }

    // 4. Generate Fake BattleHistory for the "DeadEye" Bot (Bot 2) to earn the DEADEYE badge
    const deadEyeBotId = "65a1b2c3d4e5f6a7b8c9d0e2"; // nusrat_jahan
    const existingDeadEyeHistoryCount = await BattleHistory.countDocuments({ players: deadEyeBotId });

    if (existingDeadEyeHistoryCount < 50) {
        AppLogger.info("Generating fake BattleHistory for DeadEye bot to secure DEADEYE badge...");
        const historyToCreate = [];
        const opponentPool = BOT_IDS.filter(id => id !== deadEyeBotId);

        for (let i = 0; i < 50; i++) {
            const opponentId = opponentPool[i % opponentPool.length];
            const daysAgo = 50 - i;
            const battleDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

            // 🚀 UPDATED: Give her 93-100% accuracy per 15-question match to guarantee an overall ~96% average
            const correctAnswers = i % 5 === 0 ? 14 : 15;
            const answeredQuestions = 15;

            historyToCreate.push({
                battleId: `fake-deadeye-${deadEyeBotId}-${i}`,
                subject_code: "HSC-174",
                chapter: 1,
                questions: [],
                players: [deadEyeBotId, opponentId],
                scores: { [deadEyeBotId]: correctAnswers, [opponentId]: 6 },
                players_answers: { [deadEyeBotId]: {}, [opponentId]: {} },
                winner: deadEyeBotId,
                players_answers_durations: { [deadEyeBotId]: {}, [opponentId]: {} },
                player_results: {
                    [deadEyeBotId]: {
                        correctAnswers,
                        wrongAnswers: answeredQuestions - correctAnswers,
                        answeredQuestions,
                        accuracy: (correctAnswers / answeredQuestions) * 100
                    },
                    [opponentId]: { correctAnswers: 6, wrongAnswers: 9, answeredQuestions: 15, accuracy: 40 }
                },
                botuserid: null,
                isBot: false,
                isForfeit: false,
                finalizedAt: battleDate,
                createdAt: battleDate,
                updatedAt: battleDate
            });
        }

        await BattleHistory.insertMany(historyToCreate, { ordered: false });
    }

    // 5. Trigger Badge Evaluation
    AppLogger.info("Triggering forced badge evaluation to assign seeded bot badges...");
    try {
        await runDailyBadgeEvaluation({ force: true });
        AppLogger.info("Badge evaluation completed successfully.");
    } catch (error) {
        AppLogger.error("Failed to trigger badge evaluation during bot seeding", error);
    }

    // 6. Sync Redis Bot Pool
    AppLogger.info("Syncing battle bot pool to Redis...");
    const roomKeys = BOT_IDS.map((userId) => `battle:user:${userId}:room`);
    const availableCount = Number(await redisClient.eval(
        SYNC_BOT_POOL_SCRIPT,
        roomKeys.length + 1,
        BATTLE_BOT_POOL_KEY,
        ...roomKeys,
        ...BOT_IDS
    ));

    AppLogger.info(`Battle bot seeding completed. Total: ${BOT_IDS.length}, Available in Redis: ${availableCount}`);

    return {
        totalBots: BOT_IDS.length,
        createdBots: usersToCreate.length,
        availableBots: availableCount
    };
}