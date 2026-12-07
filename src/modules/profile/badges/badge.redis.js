import mongoose from "mongoose";
import { redis } from "../../../config/redis.js";
import { AppLogger } from "../../../utils/logger.js";
import { User } from "../../../models/user.model.js";
import { BadgeState } from "./badgeState.model.js";
import {
  BADGE_CODE_BY_SLUG,
  BADGE_PRIORITY_ORDER,
  DEFAULT_BADGE_DEFINITIONS,
} from "./badge.config.js";
import { withBadgeAllocationLock } from "./badge.lock.js";

const REDIS_KEYS = Object.freeze({
  ACTIVE_BY_USER: "badges:active_by_user",
  CACHE_READY: "badges:active_by_user:ready",
  CHAMPIONS_LIST: "badges:champions_list",
});

const BADGE_CODES = new Set(Object.values(BADGE_CODE_BY_SLUG));
const PRIORITY = new Map(BADGE_PRIORITY_ORDER.map((slug, index) => [slug, index]));
const SLUG_BY_CODE = new Map(
  Object.entries(BADGE_CODE_BY_SLUG).map(([slug, code]) => [code, slug])
);
const PUBLISH_CACHE_SCRIPT = `
if redis.call("EXISTS", KEYS[1]) == 1 then
  redis.call("RENAME", KEYS[1], KEYS[2])
  redis.call("PERSIST", KEYS[2])
else
  redis.call("DEL", KEYS[2])
end
redis.call("SET", KEYS[3], "1")
redis.call("DEL", KEYS[4])
return 1
`;
let lastFallbackLogAt = 0;
let badgeCacheSyncInFlight = false;
let nextBadgeCacheSyncAt = 0;

const emptyBadge = () => ({ hasBadge: false, code: null });
const getPriority = (slug) => PRIORITY.get(slug) ?? Number.MAX_SAFE_INTEGER;

function logCacheFallback(error) {
  if (Date.now() - lastFallbackLogAt < 60_000) return;
  lastFallbackLogAt = Date.now();
  AppLogger.warn("[Badges] Redis cache unavailable; using MongoDB assignments.", {
    component: "badge-cache",
    errorName: error?.name || "RedisError",
  });
}

function scheduleBadgeCacheSync() {
  if (badgeCacheSyncInFlight || Date.now() < nextBadgeCacheSyncAt) return;

  badgeCacheSyncInFlight = true;
  nextBadgeCacheSyncAt = Date.now() + 30_000;
  setImmediate(async () => {
    try {
      const result = await syncBadgesToRedis();
      if (result.synced) nextBadgeCacheSyncAt = 0;
    } catch (error) {
      logCacheFallback(error);
    } finally {
      badgeCacheSyncInFlight = false;
    }
  });
}

async function publishBadgeCache() {
  const states = await BadgeState.find({})
    .select("badgeSlug holders.userId")
    .lean();
  const holderIds = Array.from(
    new Set(states.flatMap((state) => (state.holders || []).map((holder) => String(holder.userId))))
  ).filter((userId) => mongoose.Types.ObjectId.isValid(userId));
  const activeUsers = holderIds.length
    ? await User.find({ _id: { $in: holderIds }, status: "ACTIVE" }).select("_id").lean()
    : [];
  const activeUserIds = new Set(activeUsers.map((user) => String(user._id)));
  const assignments = new Map();

  for (const state of states) {
    const code = BADGE_CODE_BY_SLUG[state.badgeSlug];
    if (!code) continue;

    for (const holder of state.holders || []) {
      const userId = String(holder.userId);
      if (!activeUserIds.has(userId)) continue;
      const previous = assignments.get(userId);
      if (!previous || getPriority(state.badgeSlug) < getPriority(previous.slug)) {
        assignments.set(userId, { slug: state.badgeSlug, code });
      }
    }
  }

  const entries = Object.fromEntries(
    Array.from(assignments, ([userId, assignment]) => [userId, assignment.code])
  );
  const tempKey = `${REDIS_KEYS.ACTIVE_BY_USER}:tmp:${process.pid}:${Date.now()}`;
  if (Object.keys(entries).length > 0) {
    await redis.hset(tempKey, entries);
    await redis.expire(tempKey, 60);
  }

  await redis.eval(
    PUBLISH_CACHE_SCRIPT,
    4,
    tempKey,
    REDIS_KEYS.ACTIVE_BY_USER,
    REDIS_KEYS.CACHE_READY,
    REDIS_KEYS.CHAMPIONS_LIST
  );

  return { synced: true, badgedUsersCount: Object.keys(entries).length };
}

export async function syncBadgesToRedis({ lockHeld = false } = {}) {
  if (lockHeld) return publishBadgeCache();
  const lock = await withBadgeAllocationLock(publishBadgeCache);
  return lock.acquired
    ? lock.result
    : { synced: false, skipped: true, reason: "allocation_in_progress" };
}

export async function invalidateBadgeCache() {
  try {
    await redis.del(REDIS_KEYS.CACHE_READY);
    return true;
  } catch (error) {
    logCacheFallback(error);
    return false;
  }
}

async function readBadgeMapFromRedis(userIds) {
  const response = await redis
    .multi()
    .get(REDIS_KEYS.CACHE_READY)
    .hmget(REDIS_KEYS.ACTIVE_BY_USER, ...userIds)
    .exec();
  for (const [error] of response || []) {
    if (error) throw error;
  }

  if (response?.[0]?.[1] !== "1") return null;

  const values = response?.[1]?.[1] || [];
  const badgeMap = {};
  for (const [index, userId] of userIds.entries()) {
    const code = values[index] || null;
    if (code && !BADGE_CODES.has(code)) return null;
    badgeMap[userId] = code ? { hasBadge: true, code } : emptyBadge();
  }
  return badgeMap;
}

function mapBadgeAssignments(states, userIds) {
  const badgeMap = Object.fromEntries(userIds.map((userId) => [userId, emptyBadge()]));
  for (const state of states) {
    const code = BADGE_CODE_BY_SLUG[state.badgeSlug];
    if (!code) continue;
    for (const holder of state.holders || []) {
      const userId = String(holder.userId);
      if (!Object.prototype.hasOwnProperty.call(badgeMap, userId)) continue;
      const current = badgeMap[userId];
      if (!current.hasBadge || getPriority(state.badgeSlug) < getPriority(
        SLUG_BY_CODE.get(current.code)
      )) {
        badgeMap[userId] = { hasBadge: true, code };
      }
    }
  }
  return badgeMap;
}

async function readBadgeMapFromMongo(userIds) {
  const objectIds = userIds
    .filter((userId) => mongoose.Types.ObjectId.isValid(userId))
    .map((userId) => new mongoose.Types.ObjectId(userId));
  if (objectIds.length === 0) return mapBadgeAssignments([], userIds);

  const [states, activeUsers] = await Promise.all([
    BadgeState.find({ "holders.userId": { $in: objectIds } })
      .select("badgeSlug holders.userId")
      .lean(),
    User.find({ _id: { $in: objectIds }, status: "ACTIVE" }).select("_id").lean(),
  ]);
  const activeUserIds = new Set(activeUsers.map((user) => String(user._id)));
  const activeUserStates = states.map((state) => ({
    ...state,
    holders: (state.holders || []).filter((holder) => activeUserIds.has(String(holder.userId))),
  }));
  return mapBadgeAssignments(activeUserStates, userIds);
}

export async function getUsersBadgeMap(userIds = []) {
  const normalizedIds = Array.from(
    new Set((userIds || []).filter(Boolean).map((id) => String(id)))
  );
  if (normalizedIds.length === 0) return {};

  try {
    const cached = await readBadgeMapFromRedis(normalizedIds);
    if (cached) return cached;
    scheduleBadgeCacheSync();
  } catch (error) {
    logCacheFallback(error);
    scheduleBadgeCacheSync();
  }

  return readBadgeMapFromMongo(normalizedIds);
}

export async function getUserBadges(userId) {
  if (!userId) return emptyBadge();
  const map = await getUsersBadgeMap([userId]);
  return map[String(userId)] || emptyBadge();
}

export async function getChampionsList() {
  const states = await BadgeState.find({})
    .select("badgeSlug maxHolders evaluationMetric lastEvaluatedDateKey holders")
    .lean();
  const holderIds = Array.from(
    new Set(states.flatMap((state) => (state.holders || []).map((holder) => String(holder.userId))))
  ).filter((userId) => mongoose.Types.ObjectId.isValid(userId));
  const users = holderIds.length
    ? await User.find({ _id: { $in: holderIds }, status: "ACTIVE" })
      .select("_id name username avatar")
      .lean()
    : [];
  const usersById = new Map(users.map((user) => [String(user._id), user]));
  const resolvedBadges = mapBadgeAssignments(states, holderIds);
  const statesBySlug = new Map(states.map((state) => [state.badgeSlug, state]));
  const orderedSlugs = [
    ...DEFAULT_BADGE_DEFINITIONS.map((definition) => definition.badgeSlug),
    ...states
      .map((state) => state.badgeSlug)
      .filter((slug) => !DEFAULT_BADGE_DEFINITIONS.some((definition) => definition.badgeSlug === slug)),
  ];

  return orderedSlugs.map((badgeSlug) => {
    const state = statesBySlug.get(badgeSlug);
    const holders = Array.isArray(state?.holders) ? state.holders : [];
    return {
      badgeSlug,
      badgeCode: BADGE_CODE_BY_SLUG[badgeSlug] || null,
      maxHolders: state?.maxHolders ?? 1,
      evaluationMetric: state?.evaluationMetric ?? null,
      lastEvaluatedDateKey: state?.lastEvaluatedDateKey ?? null,
      holders: holders.map((holder) => {
        const userId = String(holder.userId);
        const user = usersById.get(userId);
        const badge = resolvedBadges[userId] || emptyBadge();
        return {
          userId,
          rank: holder.rank,
          metricValue: holder.metricValue,
          sampleSize: holder.sampleSize ?? null,
          assignedDateKey: holder.assignedDateKey,
          user: user && badge.hasBadge && badge.code === BADGE_CODE_BY_SLUG[badgeSlug]
            ? {
              id: userId,
              name: user.name ?? null,
              username: user.username ?? null,
              avatar: user.avatar ?? null,
              badge,
            }
            : null,
        };
      }),
    };
  });
}

export async function revokeUserBadgeCache(userId) {
  if (!userId) return;
  await redis.hdel(REDIS_KEYS.ACTIVE_BY_USER, String(userId));
}

redis.on("ready", scheduleBadgeCacheSync);

export { REDIS_KEYS };
