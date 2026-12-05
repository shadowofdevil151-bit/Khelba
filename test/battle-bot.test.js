import test from "node:test";
import assert from "node:assert/strict";
import { createBotAnswerPlan } from "../src/modules/battle/battle.bot.js";

test("ten-question bot plans vary from five to nine correct with most centered at seven", () => {
    const planForRoll = (roll) => {
        let isAccuracyRoll = true;
        return createBotAnswerPlan(10, (min) => {
            if (isAccuracyRoll) {
                isAccuracyRoll = false;
                return roll;
            }
            return min;
        });
    };

    assert.equal(planForRoll(0).length, 5);
    assert.equal(planForRoll(20).length, 6);
    assert.equal(planForRoll(50).length, 7);
    assert.equal(planForRoll(80).length, 8);
    assert.equal(planForRoll(99).length, 9);
    const indexes = planForRoll(50);
    assert.equal(new Set(indexes).size, 7);
    assert.ok(indexes.every((index) => index >= 0 && index < 10));
});

test("bot answer plan supports a single question", () => {
    assert.deepEqual(createBotAnswerPlan(1, (min) => min), [0]);
});

test("bot answer plan rejects invalid question counts", () => {
    assert.throws(() => createBotAnswerPlan(0), TypeError);
});
