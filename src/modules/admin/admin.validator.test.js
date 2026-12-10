import assert from "node:assert/strict";
import test from "node:test";
import { AdminValidator } from "./admin.validator.js";

const userId = "507f1f77bcf86cd799439011";

test("Architect holder assignment accepts up to five holders", () => {
  const result = AdminValidator.setManualBadge.safeParse({
    body: { userIds: Array(5).fill(userId), maxHolders: 5 },
    query: {},
    params: { badgeSlug: "Architect" },
  });

  assert.equal(result.success, true);
});

test("Architect holder assignment rejects more than five holders", () => {
  const result = AdminValidator.setManualBadge.safeParse({
    body: { userIds: Array(6).fill(userId), maxHolders: 6 },
    query: {},
    params: { badgeSlug: "Architect" },
  });

  assert.equal(result.success, false);
});

test("Architect holder removal requires an Architect slug and valid user id", () => {
  const valid = AdminValidator.removeManualBadgeHolder.safeParse({
    body: {},
    query: {},
    params: { badgeSlug: "Architect", userId },
  });
  const invalid = AdminValidator.removeManualBadgeHolder.safeParse({
    body: {},
    query: {},
    params: { badgeSlug: "King", userId: "invalid" },
  });

  assert.equal(valid.success, true);
  assert.equal(invalid.success, false);
});
