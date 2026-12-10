import assert from "node:assert/strict";
import test from "node:test";
import { getAcademicLevelProgress, getAcademicLevelIconPath, syncAcademicProgress } from "./academicLevel.js";

const thresholds = { ROOKIE: 0, VIPER: 10, WOLF: 50, DRAGON: 100, IMMORTAL: 120 };

test("calculates progress within the current tier", () => {
    const progress = getAcademicLevelProgress(
        { academicLevel: "VIPER", completedChaptersCount: 20 },
        thresholds
    );

    assert.equal(progress.percentage, 25);
    assert.equal(progress.nextLevel, "WOLF");
    assert.equal(progress.nextThreshold, 50);
});

test("avoids division by zero when tier thresholds are equal", () => {
    const progress = getAcademicLevelProgress(
        { academicLevel: "VIPER", completedChaptersCount: 10 },
        { ...thresholds, WOLF: 10 }
    );

    assert.equal(progress.percentage, 0);
});

test("marks Immortal as complete and resolves the level icon asset", () => {
    const progress = getAcademicLevelProgress(
        { academicLevel: "IMMORTAL", completedChaptersCount: 120 },
        thresholds
    );

    assert.equal(progress.percentage, 100);
    assert.equal(progress.nextLevel, null);
    assert.equal(getAcademicLevelIconPath("IMMORTAL"), "/academic-level-acatars/immortal.webp");
});

test("keeps unavailable next-tier thresholds finite", () => {
    const progress = getAcademicLevelProgress(
        { academicLevel: "DRAGON", completedChaptersCount: 105 },
        { ROOKIE: 0, VIPER: 10, WOLF: 50, DRAGON: 100 }
    );

    assert.equal(progress.percentage, 0);
    assert.equal(progress.nextThreshold, null);
    assert.ok(Number.isFinite(progress.percentage));
});

test("syncs a completed chapter's updated level into the authenticated user", () => {
    let user = { academicLevel: "ROOKIE", completedChaptersCount: 9 };
    syncAcademicProgress((update) => { user = update(user); }, {
        academicLevel: "VIPER",
        completedChaptersCount: 10
    });

    assert.deepEqual(user, { academicLevel: "VIPER", completedChaptersCount: 10 });
});
