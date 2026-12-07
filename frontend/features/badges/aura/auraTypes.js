/**
 * @typedef {"architect" | "king" | "killer" | "deadEye" | "titan"} BadgeId
 * @typedef {{ badge: BadgeId | null, auraEnabled: boolean }} PlayerBadgeInfo
 */

export const BADGE_IDS = Object.freeze(["architect", "king", "killer", "deadEye", "titan"]);

const BADGE_ID_SET = new Set(BADGE_IDS);
const BADGE_ALIASES = Object.freeze({
    deadeye: "deadEye",
    butcher: "killer"
});

export function normalizeBadgeId(value) {
    if (typeof value !== "string") return null;
    const key = value.trim().toLowerCase().replace(/[\s_-]+/g, "");
    const canonical = BADGE_ALIASES[key] || key;
    return BADGE_ID_SET.has(canonical) ? canonical : null;
}

/**
 * Accepts the current player.badgeInfo contract, a direct PlayerBadgeInfo,
 * or the legacy badge DTO so the UI can migrate without leaking opt-out state.
 * @param {unknown} player
 * @returns {PlayerBadgeInfo}
 */
export function getPlayerBadgeInfo(player) {
    if (!player || typeof player !== "object") return { badge: null, auraEnabled: false };

    const account = /** @type {Record<string, any>} */ (player);
    const rawInfo = account.badgeInfo
        ?? account.badge_info
        ?? account.profile?.badgeInfo
        ?? account.profile?.badge_info;
    const rawBadge = account.badge ?? account.profile?.badge;
    const info = rawInfo && typeof rawInfo === "object"
        ? rawInfo
        : rawBadge && typeof rawBadge === "object"
            ? rawBadge
            : account;

    const preference = [
        account.badgeAuraEnabled,
        account.profile?.badgeAuraEnabled,
        info.auraEnabled,
        account.auraEnabled,
        account.profile?.auraEnabled
    ]
        .find((value) => typeof value === "boolean");
    const badgeCandidates = [
        Object.prototype.hasOwnProperty.call(info, "badge") ? info.badge : null,
        info.hasBadge === true ? info.code : null,
        rawBadge?.hasBadge === true ? rawBadge.code : rawBadge,
        account.code
    ];
    const normalizedBadge = badgeCandidates.map(normalizeBadgeId).find(Boolean) || null;
    const enabled = preference ?? Boolean(normalizedBadge);

    return { badge: normalizedBadge, auraEnabled: enabled };
}

/**
 * @param {Record<string, any>} player
 * @param {boolean} auraEnabled
 * @returns {Record<string, any>}
 */
export function withAuraEnabled(player, auraEnabled) {
    const currentInfo = getPlayerBadgeInfo(player);
    return {
        ...player,
        badgeAuraEnabled: auraEnabled,
        avatarDisplay: auraEnabled ? "badge" : "profile",
        badgeInfo: { ...currentInfo, auraEnabled }
    };
}

export function getBadgePortraitUrl(player) {
    if (!player || typeof player !== "object") return null;

    const preference = [
        player.badgeAuraEnabled,
        player.profile?.badgeAuraEnabled,
        player.badgeInfo?.auraEnabled,
        player.badge_info?.auraEnabled,
        player.auraEnabled,
        player.profile?.auraEnabled
    ].find((value) => typeof value === "boolean");
    const avatarDisplay = player.avatarDisplay ?? player.profile?.avatarDisplay;
    const { badge } = getPlayerBadgeInfo(player);
    const showBadge = avatarDisplay === "badge" || preference === true;
    return showBadge && badge ? `/badge-avatars/${badge}.svg` : null;
}
