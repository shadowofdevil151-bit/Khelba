import test from "node:test";
import assert from "node:assert/strict";
import { hasPasswordCredential } from "../src/modules/auth/passwordReset.utils.js";

test("local and Google-linked accounts with passwords are eligible for password reset and change", () => {
    assert.equal(hasPasswordCredential({ provider: "GOOGLE", password: "$2b$hash" }), true);
    assert.equal(hasPasswordCredential({ provider: "LOCAL", password: "$2b$hash" }), true);
    assert.equal(hasPasswordCredential({ provider: "GOOGLE" }), false);
    assert.equal(hasPasswordCredential(null), false);
});
