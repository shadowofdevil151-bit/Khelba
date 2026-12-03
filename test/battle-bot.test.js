import test from "node:test";
import assert from "node:assert/strict";
import { createBotAnswerPlan } from "../src/modules/battle/battle.bot.js";

test("bot answer plan can assign the minimum 50% accuracy across ten questions", () => {
    let firstCall = true;
    const indexes = createBotAnswerPlan(10, (min) => {
        if (firstCall) {
            firstCall = false;
            return min;
        }
        return min;
    });

    assert.equal(indexes.length, 5);
    assert.equal(new Set(indexes).size, 5);
    assert.ok(indexes.every((index) => index >= 0 && index < 10));
});

test("bot answer plan can select 100% accuracy", () => {
    let firstCall = true;
    const indexes = createBotAnswerPlan(10, (min, max) => {
        if (firstCall) {
            firstCall = false;
            return max - 1;
        }
        return min;
    });

    assert.equal(indexes.length, 10);
    assert.equal(new Set(indexes).size, 10);
});

test("bot answer plan supports a single question", () => {
    assert.deepEqual(createBotAnswerPlan(1, (min) => min), [0]);
});

test("bot answer plan rejects invalid question counts", () => {
    assert.throws(() => createBotAnswerPlan(0), TypeError);
});
