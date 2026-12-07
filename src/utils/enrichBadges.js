import { getUsersBadgeMap } from "../modules/profile/badges/badge.redis.js";

export const EMPTY_BADGE = Object.freeze({ hasBadge: false, code: null });

export const badgeDto = (code = null) => code
  ? { hasBadge: true, code }
  : { ...EMPTY_BADGE };

const userIdOf = (user) => user?._id ?? user?.id ?? user?.userId;

export const attachBadgesToUser = (user, badgeMap) => {
  if (!user) return user;
  const userId = userIdOf(user);
  const badge = userId ? badgeMap?.[String(userId)] : null;
  const badgeInfo = badgeDto(badge?.code);
  return {
    ...user,
    avatarDisplay: typeof user.badgeAuraEnabled === "boolean"
      ? (user.badgeAuraEnabled ? "badge" : "profile")
      : (user.avatarDisplay || "profile"),
    badge: badgeInfo,
    badgeInfo: {
      badge: badgeInfo.code,
      auraEnabled: user.badgeAuraEnabled !== false,
    },
  };
};

export const attachBadgesToUsers = async (users) => {
  if (!Array.isArray(users) || users.length === 0) return users || [];
  const ids = users.map(userIdOf).filter(Boolean).map(String);
  if (ids.length === 0) return users.map((user) => attachBadgesToUser(user, {}));

  const badgeMap = await getUsersBadgeMap(ids);
  return users.map((user) => attachBadgesToUser(user, badgeMap));
};
