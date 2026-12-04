import assert from "node:assert/strict";
import test from "node:test";
import { getPlayerBadgeInfo, normalizeBadgeId, withAuraEnabled } from "../features/badges/aura/auraTypes.js";
import { createAuraSettingsService } from "../features/badges/aura/auraSettingsService.js";

test("a server opt-out overrides any viewer-side enabled value", () => {
    assert.deepEqual(
        getPlayerBadgeInfo({ auraEnabled: true, badgeInfo: { badge: "king", auraEnabled: false } }),
        { badge: "king", auraEnabled: false }
    );
});

test("legacy badge holders show their aura unless an explicit opt-out is present", () => {
    assert.deepEqual(
        getPlayerBadgeInfo({ badge: { hasBadge: true, code: "DEADEYE" } }),
        { badge: "deadEye", auraEnabled: true }
    );
    assert.deepEqual(
        getPlayerBadgeInfo({ badge: { hasBadge: true, code: "KING" }, auraEnabled: false }),
        { badge: "king", auraEnabled: false }
    );
    assert.deepEqual(
        getPlayerBadgeInfo({ badge: { hasBadge: false, code: null } }),
        { badge: null, auraEnabled: false }
    );
});

test("all backend badge codes resolve to their aura profile ids", () => {
    assert.deepEqual(
        ["ARCHITECT", "KING", "KILLER", "DEADEYE", "TITAN", "BUTCHER", "DEAD_EYE"].map(normalizeBadgeId),
        ["architect", "king", "killer", "deadEye", "titan", "killer", "deadEye"]
    );
});

test("updating the local player snapshot preserves the canonical badge info", () => {
    const player = { _id: "p1", badgeInfo: { badge: "architect", auraEnabled: false } };
    const updated = withAuraEnabled(player, true);
    assert.deepEqual(updated.badgeInfo, { badge: "architect", auraEnabled: true });
    assert.equal(player.badgeInfo.auraEnabled, false);
});

test("aura settings service can be replaced with a mock API client", async () => {
    let request;
    const service = createAuraSettingsService(async (...args) => {
        request = args;
        return { data: { ok: true } };
    });

    await service.setAuraEnabled(false);

    assert.equal(request[0], "/me/aura");
    assert.equal(request[1].method, "PATCH");
    assert.deepEqual(JSON.parse(request[1].body), { auraEnabled: false });
});
