import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { jwtDecrypt } from "jose";
import { User } from "../src/models/user.model.js";
import { securityConfig } from "../src/config/env.js";

test("access token includes the user's education level, year, and stream", async () => {
    const user = new User({
        _id: new mongoose.Types.ObjectId(),
        role: "MEMBER",
        tier: "FREE",
        tokenVersion: 1,
        profile: {
            education_level: "HSC",
            education_year: 2,
            education_stream: "ARTS"
        }
    });

    const token = await user.generateAccessToken(new mongoose.Types.ObjectId());
    const { payload } = await jwtDecrypt(token, securityConfig.tokens.accessTokenSecret);

    assert.deepEqual(payload.profile, {
        education_level: "HSC",
        education_year: 2,
        education_stream: "ARTS"
    });
});
