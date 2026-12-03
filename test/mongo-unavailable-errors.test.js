import test from "node:test";
import assert from "node:assert/strict";
import { isMongoUnavailable } from "../src/middlewares/error.middleware.js";
import { Cq } from "../src/models/cq.model.js";

test("MongoDB disconnection and buffering errors are recognized as temporary outages", () => {
    assert.equal(isMongoUnavailable({
        name: "MongooseError",
        message: "Operation `cqs.find()` buffering timed out after 10000ms"
    }), true);
    assert.equal(isMongoUnavailable({ name: "MongooseServerSelectionError" }), true);
    assert.equal(isMongoUnavailable({
        name: "MongooseError",
        message: "Cannot call `cqs.find()` before initial connection is complete if bufferCommands = false"
    }), true);
});

test("unrelated MongoDB errors are not reclassified as service outages", () => {
    assert.equal(isMongoUnavailable({ name: "ValidationError", message: "Invalid question" }), false);
    assert.equal(isMongoUnavailable({ name: "MongoServerError", code: 11000 }), false);
});

test("queries fail promptly instead of buffering for ten seconds when MongoDB is disconnected", async () => {
    const startedAt = Date.now();
    await assert.rejects(Cq.findOne().exec(), /buffering timed out/i);
    assert.ok(Date.now() - startedAt < 3000);
});
