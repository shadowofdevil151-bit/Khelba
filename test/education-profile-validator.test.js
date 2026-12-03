import test from "node:test";
import assert from "node:assert/strict";
import { AuthValidator } from "../src/modules/auth/auth.validator.js";

const registrationBody = {
    username: "student",
    email: "student@example.com",
    password: "password",
    education_level: "HSC",
    education_year: "2",
    education_stream: "SCIENCE"
};

test("registration requires a valid education level, class year, and stream", () => {
    const parsed = AuthValidator.registerSchema.safeParse({ body: registrationBody });
    assert.equal(parsed.success, true);
    assert.equal(parsed.data.body.education_year, 2);

    assert.equal(AuthValidator.registerSchema.safeParse({
        body: { ...registrationBody, education_level: "HSC", education_year: "3" }
    }).success, false);
    assert.equal(AuthValidator.registerSchema.safeParse({
        body: { ...registrationBody, education_stream: undefined }
    }).success, false);

    const school = AuthValidator.registerSchema.safeParse({
        body: { ...registrationBody, education_level: "SCHOOL", education_year: "8" }
    });
    assert.equal(school.success, true);
});

test("Google password setup also requires education profile fields", () => {
    const body = { token: "setup-token", password: "password", ...registrationBody };
    delete body.username;
    delete body.email;

    assert.equal(AuthValidator.setPasswordSchema.safeParse({ body }).success, true);
    assert.equal(AuthValidator.setPasswordSchema.safeParse({
        body: { token: "setup-token", password: "password" }
    }).success, false);
});
