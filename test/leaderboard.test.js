import test from "node:test";
import assert from "node:assert/strict";
import { buildLeaderboardBattleStats } from "../src/modules/leaderboard/leaderboard.service.js";

test("leaderboard battle analytics summarize match outcomes and answer accuracy", () => {
    assert.deepEqual(buildLeaderboardBattleStats({
        battle_count: { total: 12, win: 8, losses: 3, draw: 1 },
        performance: {
            answered_questions: 32,
            correct_answers: 26,
            wrong_answers: 5
        }
    }), {
        totalBattles: 12,
        wins: 8,
        losses: 3,
        draws: 1,
        answeredQuestions: 32,
        correctAnswers: 26,
        wrongAnswers: 5,
        accuracy: 81.25
    });
});

test("leaderboard battle analytics safely return zeros when no report exists", () => {
    assert.deepEqual(buildLeaderboardBattleStats(null), {
        totalBattles: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        answeredQuestions: 0,
        correctAnswers: 0,
        wrongAnswers: 0,
        accuracy: 0
    });
});
