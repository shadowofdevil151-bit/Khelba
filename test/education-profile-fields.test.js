import test from "node:test";
import assert from "node:assert/strict";
import {
    classForEducationYear,
    classOptionsForLevel,
    educationYearForClass
} from "../frontend/lib/education.js";

test("class choices map to the education years stored by the backend", () => {
    assert.deepEqual(classOptionsForLevel("SSC"), [
        { value: "9", year: 1 },
        { value: "10", year: 2 }
    ]);
    assert.equal(educationYearForClass("HSC", "12"), 2);
    assert.equal(educationYearForClass("SCHOOL", "8"), 8);
    assert.equal(classForEducationYear("SSC", 2), "10");
    assert.equal(educationYearForClass("HSC", "8"), null);
});
