import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {
  allocateBadgeCandidates,
  buildBadgeStateDiff,
} from "../src/modules/profile/badges/badge.allocation.js";
import { BADGE_HISTORY_EVENTS, BADGE_SLUGS } from "../src/modules/profile/badges/badge.config.js";

test("badge allocation respects reserved owners and priority without duplicate assignment", () => {
  const candidatesBySlug = new Map([
    [BADGE_SLUGS.KING, [{ userId: "a" }, { userId: "b" }]],
    [BADGE_SLUGS.BUTCHER, [{ userId: "b" }, { userId: "c" }]],
    [BADGE_SLUGS.DEADEYE, [{ userId: "c" }, { userId: "d" }]],
    [BADGE_SLUGS.TITAN, [{ userId: "e" }]],
  ]);
  const allocation = allocateBadgeCandidates({
    priority: [
      BADGE_SLUGS.KING,
      BADGE_SLUGS.BUTCHER,
      BADGE_SLUGS.DEADEYE,
      BADGE_SLUGS.TITAN,
    ],
    candidatesBySlug,
    maxHoldersBySlug: {
      [BADGE_SLUGS.KING]: 1,
      [BADGE_SLUGS.BUTCHER]: 1,
      [BADGE_SLUGS.DEADEYE]: 1,
      [BADGE_SLUGS.TITAN]: 1,
    },
    reservedUserIds: ["a"],
  });

  assert.deepEqual(allocation.get(BADGE_SLUGS.KING).map(({ userId }) => userId), ["b"]);
  assert.deepEqual(allocation.get(BADGE_SLUGS.BUTCHER).map(({ userId }) => userId), ["c"]);
  assert.deepEqual(allocation.get(BADGE_SLUGS.DEADEYE).map(({ userId }) => userId), ["d"]);
  assert.deepEqual(allocation.get(BADGE_SLUGS.TITAN).map(({ userId }) => userId), ["e"]);
});

test("zero badge capacity does not consume candidates", () => {
  const allocation = allocateBadgeCandidates({
    priority: [BADGE_SLUGS.KING, BADGE_SLUGS.BUTCHER],
    candidatesBySlug: new Map([
      [BADGE_SLUGS.KING, [{ userId: "a" }]],
      [BADGE_SLUGS.BUTCHER, [{ userId: "a" }]],
    ]),
    maxHoldersBySlug: {
      [BADGE_SLUGS.KING]: 0,
      [BADGE_SLUGS.BUTCHER]: 1,
    },
  });

  assert.deepEqual(allocation.get(BADGE_SLUGS.KING), []);
  assert.deepEqual(allocation.get(BADGE_SLUGS.BUTCHER).map(({ userId }) => userId), ["a"]);
});

test("badge state diffs preserve removed holders and create an audit event", () => {
  const oldUserId = new mongoose.Types.ObjectId();
  const newUserId = new mongoose.Types.ObjectId();
  const now = new Date("2026-02-01T00:00:00.000Z");
  const diff = buildBadgeStateDiff({
    badgeSlug: BADGE_SLUGS.KING,
    holders: [{
      userId: oldUserId,
      rank: 1,
      metricValue: 25,
      assignedDateKey: "2026-01-01",
      assignedAt: now,
    }],
    previousHolders: [],
  }, [{
    userId: newUserId,
    rank: 1,
    metricValue: 30,
    sampleSize: null,
  }], "2026-02-01", now);

  assert.equal(diff.lineupChanged, true);
  assert.equal(diff.previousHolders.length, 1);
  assert.equal(String(diff.previousHolders[0].userId), String(oldUserId));
  assert.equal(diff.history.eventType, BADGE_HISTORY_EVENTS.DETHRONED);
  assert.deepEqual(diff.history.fromUserIds.map(String), [String(oldUserId)]);
});
