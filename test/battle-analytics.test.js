import test from "node:test";
import assert from "node:assert/strict";
import { mapBattleAnalyticsHistory } from "../src/modules/battle/battle.analytics.mapper.js";

test("battle analytics maps a win with score, performance, and opponent details", () => {
    const mapped = mapBattleAnalyticsHistory([{
        battleId: "battle-1",
        subject_code: "HSC-PHY-1",
        chapter: 3,
        players: ["user-1", "user-2"],
        scores: new Map([["user-1", 120], ["user-2", 80]]),
        winner: "user-1",
        player_results: {
            "user-1": { correctAnswers: 8, answeredQuestions: 10, accuracy: 80 }
        },
        finalizedAt: new Date("2025-01-02T00:00:00.000Z")
    }], "user-1", [{
        _id: "user-2",
        username: "opponent",
        avatar: { url: "https://example.test/avatar.webp" }
    }]);

    assert.deepEqual(mapped[0], {
        battleId: "battle-1",
        subjectCode: "HSC-PHY-1",
        chapter: 3,
        outcome: "win",
        ownScore: 120,
        opponentScore: 80,
        correctAnswers: 8,
        answeredQuestions: 10,
        accuracy: 80,
        isForfeit: false,
        opponent: {
            userId: "user-2",
            username: "opponent",
            avatarUrl: "https://example.test/avatar.webp",
            badge: { hasBadge: false, code: null },
            isBot: false
        },
        playedAt: new Date("2025-01-02T00:00:00.000Z")
    });
});

test("battle analytics recognizes bot draws and tolerates missing opponent records", () => {
    const mapped = mapBattleAnalyticsHistory([{
        battleId: "battle-2",
        subject_code: "HSC-CHE-1",
        chapter: 1,
        players: ["user-1", "bot-1"],
        scores: { "user-1": 40, "bot-1": 40 },
        winner: "DRAW",
        player_results: {},
        botuserid: "bot-1",
        isBot: true,
        isForfeit: true,
        createdAt: new Date("2025-02-02T00:00:00.000Z")
    }], "user-1", []);

    assert.equal(mapped[0].outcome, "draw");
    assert.equal(mapped[0].opponent.username, "Khelba Bot");
    assert.equal(mapped[0].opponent.isBot, true);
    assert.equal(mapped[0].opponentScore, 40);
    assert.equal(mapped[0].accuracy, 0);
    assert.equal(mapped[0].isForfeit, true);
    assert.equal(mapped[0].playedAt.toISOString(), "2025-02-02T00:00:00.000Z");
});
