import { redis } from "../../../config/redis.js";
import { BadgeState } from "./badgeState.model.js";
import { User } from "../../../models/user.model.js";
import { BADGE_SLUGS, DEFAULT_BADGE_DEFINITIONS } from "./badge.config.js";

const REDIS_KEYS = Object.freeze({
  ACTIVE_BY_USER: "badges:active_by_user",
  CHAMPIONS_LIST: "badges:champions_list",
});

const BADGE_PRIORITY_ORDER = Object.freeze([
  BADGE_SLUGS.ARCHITECT,
  BADGE_SLUGS.KING,
  BADGE_SLUGS.BUTCHER,
  BADGE_SLUGS.TITAN,
  BADGE_SLUGS.DEADEYE,
]);

function sortBadgesByPriority(badges) {
  return [...badges].sort((a, b) => {
    const idxA = BADGE_PRIORITY_ORDER.indexOf(a.slug);
    const idxB = BADGE_PRIORITY_ORDER.indexOf(b.slug);
    const prioA = idxA === -1 ? Number.MAX_SAFE_INTEGER : idxA;
    const prioB = idxB === -1 ? Number.MAX_SAFE_INTEGER : idxB;
    if (prioA !== prioB) return prioA - prioB;
    return a.rank - b.rank;
  });
}

function resolveEquippedStyle(preferredStyle, badges) {
  if (!badges || badges.length === 0) return null;
  if (preferredStyle && badges.some((b) => b.slug === preferredStyle)) {
    return preferredStyle;
  }
  return badges[0].slug;
}

export async function syncBadgesToRedis() {
  const badgeStates = await BadgeState.find({}).lean();

  const userBadgeEntriesMap = new Map();
  const allHolderUserIds = new Set();

  for (const state of badgeStates) {
    const holders = Array.isArray(state.holders) ? state.holders : [];
    for (const h of holders) {
      const uid = String(h.userId);
      allHolderUserIds.add(uid);

      if (!userBadgeEntriesMap.has(uid)) {
        userBadgeEntriesMap.set(uid, []);
      }

      userBadgeEntriesMap.get(uid).push({
        slug: state.badgeSlug,
        rank: h.rank,
        metricValue: h.metricValue,
        sampleSize: h.sampleSize ?? null,
        assignedDateKey: h.assignedDateKey,
      });
    }
  }

  const holderIdsArray = Array.from(allHolderUserIds);
  const users =
    holderIdsArray.length > 0
      ? await User.find({ _id: { $in: holderIdsArray } })
          .select("_id activeBadgeStyle name username avatar")
          .lean()
      : [];

  const userDocMap = new Map(users.map((u) => [String(u._id), u]));

  const hashEntries = {};
  for (const [uid, rawBadges] of userBadgeEntriesMap.entries()) {
    const sortedBadges = sortBadgesByPriority(rawBadges);
    const userDoc = userDocMap.get(uid);
    const equippedStyle = resolveEquippedStyle(
      userDoc?.activeBadgeStyle ?? null,
      sortedBadges
    );

    hashEntries[uid] = JSON.stringify({
      badges: sortedBadges,
      equippedStyle,
    });
  }

  const stateBySlug = new Map(badgeStates.map((s) => [s.badgeSlug, s]));
  const orderedSlugs = [
    ...DEFAULT_BADGE_DEFINITIONS.map((d) => d.badgeSlug),
    ...badgeStates
      .map((s) => s.badgeSlug)
      .filter(
        (slug) => !DEFAULT_BADGE_DEFINITIONS.some((d) => d.badgeSlug === slug)
      ),
  ];

  const championsList = orderedSlugs.map((slug) => {
    const state = stateBySlug.get(slug);
    const holders = Array.isArray(state?.holders) ? state.holders : [];

    return {
      badgeSlug: slug,
      maxHolders: state?.maxHolders ?? 1,
      evaluationMetric: state?.evaluationMetric ?? null,
      lastEvaluatedDateKey: state?.lastEvaluatedDateKey ?? null,
      holders: holders.map((h) => {
        const u = userDocMap.get(String(h.userId));
        return {
          userId: String(h.userId),
          rank: h.rank,
          metricValue: h.metricValue,
          sampleSize: h.sampleSize ?? null,
          assignedDateKey: h.assignedDateKey,
          user: u
            ? {
                id: String(u._id),
                name: u.name ?? null,
                username: u.username ?? null,
                avatar: u.avatar ?? null,
              }
            : null,
        };
      }),
    };
  });

// ... (Keep all the existing logic that builds hashEntries and championsList) ...

  // FIX 4: Atomic Redis update to prevent cache flickering
  const tempKey = `${REDIS_KEYS.ACTIVE_BY_USER}:temp`;
  if (Object.keys(hashEntries).length > 0) {
    await redis.hset(tempKey, hashEntries);
    await redis.rename(tempKey, REDIS_KEYS.ACTIVE_BY_USER);
  } else {
    await redis.del(REDIS_KEYS.ACTIVE_BY_USER);
  }

  await redis.set(REDIS_KEYS.CHAMPIONS_LIST, JSON.stringify(championsList));

  return {
    badgedUsersCount: Object.keys(hashEntries).length,
    championsCount: championsList.length,
  };
}

// ... (Keep getUsersBadgeMap, getUserBadges, getChampionsList exactly as they are) ...


export async function getUsersBadgeMap(userIds = []) {
  const normalizedIds = Array.from(
    new Set((userIds || []).filter(Boolean).map((id) => String(id)))
  );

  const result = {};
  for (const id of normalizedIds) {
    result[id] = { badges: [], equippedStyle: null };
  }

  if (normalizedIds.length === 0) return result;

  const rawValues = await redis.hmget(
    REDIS_KEYS.ACTIVE_BY_USER,
    ...normalizedIds
  );

  normalizedIds.forEach((id, idx) => {
    const raw = rawValues?.[idx];
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const badges = Array.isArray(parsed.badges) ? parsed.badges : [];
      result[id] = {
        badges,
        equippedStyle: parsed.equippedStyle ?? badges[0]?.slug ?? null,
      };
    } catch {
      result[id] = { badges: [], equippedStyle: null };
    }
  });

  return result;
}

export async function getUserBadges(userId) {
  if (!userId) return { badges: [], equippedStyle: null };
  const map = await getUsersBadgeMap([userId]);
  return map[String(userId)] || { badges: [], equippedStyle: null };
}

export async function getChampionsList() {
  const cached = await redis.get(REDIS_KEYS.CHAMPIONS_LIST);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch {
      // fall through to resync
    }
  }
  await syncBadgesToRedis();
  const refreshed = await redis.get(REDIS_KEYS.CHAMPIONS_LIST);
  return refreshed ? JSON.parse(refreshed) : [];
}

// ... (keep all existing code) ...

/**
 * INSTANTLY removes a user's badge from the Redis cache.
 * Call this immediately if a user is banned, deleted, or restricted by an admin.
 */
export async function revokeUserBadgeCache(userId) {
  if (!userId) return;
  await redis.hdel(REDIS_KEYS.ACTIVE_BY_USER, String(userId));
}

export { REDIS_KEYS, BADGE_PRIORITY_ORDER, resolveEquippedStyle };