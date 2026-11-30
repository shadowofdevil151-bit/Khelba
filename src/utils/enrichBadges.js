import { getUsersBadgeMap, getUserBadges } from "../modules/profile/badges/badge.redis.js";

/**
 * Attaches badge data to a single user object if they hold any badges.
 */
export const attachBadgesToUser = (user, badgeMap) => {
  if (!user) return user;
  const uid = String(user._id || user.id);
  const badgeData = badgeMap[uid];
  
  // Only attach the field if they actually have badges
  if (badgeData && badgeData.badges && badgeData.badges.length > 0) {
    return {
      ...user,
      badge: {
        equippedStyle: badgeData.equippedStyle,
        badges: badgeData.badges
      }
    };
  }
  return user;
};

/**
 * Fetches badge data from Redis in bulk and attaches it to an array of users.
 */
export const attachBadgesToUsers = async (users) => {
  if (!users || users.length === 0) return [];
  const ids = users.map(u => String(u._id || u.id)).filter(Boolean);
  if (ids.length === 0) return users;
  
  const badgeMap = await getUsersBadgeMap(ids);
  return users.map(user => attachBadgesToUser(user, badgeMap));
};