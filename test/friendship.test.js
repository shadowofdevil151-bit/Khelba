import test from "node:test";
import assert from "node:assert/strict";
import { relationFrom, resolveFriendStatus, uniqueFriendIds } from "../src/modules/user/friendship.utils.js";

test("duplicate stored relations resolve to the latest state and one friend entry", () => {
    const entries = [
        { user: "requester", status: "requested", updatedAt: "2026-01-01T00:00:00Z" },
        { user: "requester", status: "accepted", updatedAt: "2026-01-02T00:00:00Z" },
        { user: "other", status: "requested", updatedAt: "2026-01-01T00:00:00Z" }
    ];

    const latest = relationFrom(entries, "requester");
    assert.equal(latest.status, "accepted");
    assert.equal(resolveFriendStatus(latest, null, "recipient", "requester").friendStatus, "friends");
    assert.deepEqual(uniqueFriendIds(entries), ["requester", "other"]);
    const declined = relationFrom([
        { user: "requester", status: "requested", updatedAt: "2026-01-01T00:00:00Z" },
        { user: "requester", status: "rejected", requestedBy: "requester", updatedAt: "2026-01-02T00:00:00Z" }
    ], "requester");
    assert.equal(resolveFriendStatus(declined, null, "recipient", "requester").friendStatus, "none");
    assert.equal(resolveFriendStatus(
        { user: "requester", status: "rejected", requestedBy: "requester", updatedAt: "2026-01-03T00:00:00Z" },
        { user: "recipient", status: "requested", requestedBy: "requester", updatedAt: "2026-01-02T00:00:00Z" },
        "recipient",
        "requester"
    ).friendStatus, "none");
});

test("friend id collection ignores corrupt missing references", () => {
    assert.deepEqual(uniqueFriendIds([
        { user: "valid-id" },
        { user: "valid-id" },
        { user: null },
        {},
        { user: {} }
    ]), ["valid-id"]);
});

test("friendship status treats an accepted relation on either side as friends", () => {
    assert.deepEqual(
        resolveFriendStatus(null, { status: "accepted" }, "viewer", "target"),
        { relationStatus: "accepted", friendStatus: "friends", friendshipStatus: "friends", requestSentAt: null }
    );
});

test("friendship status derives request direction from requester identity", () => {
    assert.deepEqual(
        resolveFriendStatus(null, {
            status: "requested",
            requestedBy: "viewer",
            updatedAt: "request-date"
        }, "viewer", "target"),
        {
            relationStatus: "requested",
            friendStatus: "pending_sent",
            friendshipStatus: "pending_out",
            requestSentAt: "request-date"
        }
    );
    assert.deepEqual(
        resolveFriendStatus({ status: "requested", requestedBy: "target" }, null, "viewer", "target"),
        { relationStatus: "requested", friendStatus: "pending_received", friendshipStatus: "pending_in", requestSentAt: null }
    );
});
