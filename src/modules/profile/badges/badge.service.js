import mongoose from "mongoose";
import { ApiError } from "../../../utils/ApiError.js";
import { User } from "../../../models/user.model.js";
import { BadgeState } from "./badgeState.model.js";
import { BadgeHistory } from "./badgeHistory.model.js";
import {
  BADGE_SLUGS,
  BADGE_HISTORY_EVENTS,
  PREVIOUS_HOLDERS_LIMIT,
  getDhakaDateKey,
} from "./badge.config.js";
import { redis } from "../../../config/redis.js";
import {
  getUserBadges,
  getChampionsList,
  syncBadgesToRedis,
  REDIS_KEYS,
  resolveEquippedStyle,
} from "./badge.redis.js";

export async function getUserBadgeProfile(userId) {
  return getUserBadges(userId);
}

export async function updateEquippedBadgeStyle(userId, badgeSlug) {
  const uid = String(userId);
  const current = await getUserBadges(uid);

  if (badgeSlug !== null && badgeSlug !== undefined && badgeSlug !== "") {
    if (typeof badgeSlug !== "string" || !Object.values(BADGE_SLUGS).includes(badgeSlug)) {
      throw new ApiError(400, "Invalid badge style requested.");
    }
    const holdsBadge = current.badges.some((b) => b.slug === badgeSlug);
    if (!holdsBadge) {
      throw new ApiError(400, "You do not currently hold this badge.");
    }
  }

  const normalizedStyle =
    badgeSlug === undefined || badgeSlug === "" ? null : badgeSlug;

  await User.updateOne(
    { _id: uid },
    { $set: { activeBadgeStyle: normalizedStyle } }
  );

  if (current.badges.length > 0) {
    const resolvedStyle = resolveEquippedStyle(normalizedStyle, current.badges);
    const payload = { badges: current.badges, equippedStyle: resolvedStyle };
    await redis.hset(REDIS_KEYS.ACTIVE_BY_USER, uid, JSON.stringify(payload));
  } else {
    await redis.hdel(REDIS_KEYS.ACTIVE_BY_USER, uid);
  }

  return getUserBadges(uid);
}

export async function getChampionsShowcase() {
  return getChampionsList();
}

export async function getRecentBadgeHistory({ limit = 20, badgeSlug = null } = {}) {
  const filter = badgeSlug ? { badgeSlug } : {};
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  return BadgeHistory.find(filter)
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .populate("toUserIds", "_id name username avatar")
    .populate("fromUserIds", "_id name username avatar")
    .lean();
}

export async function setManualBadgeHolders({
  badgeSlug = BADGE_SLUGS.ARCHITECT,
  userIds = [],
  maxHolders,
  metricValue = 0,
}) {
  const state = await BadgeState.findOne({ badgeSlug });
  if (!state) {
    throw new ApiError(404, `Badge '${badgeSlug}' not found.`);
  }

  const now = new Date();
  const dateKey = getDhakaDateKey(now);

  if (maxHolders !== undefined && maxHolders !== null) {
    const parsedMax = Number(maxHolders);
    if (!Number.isInteger(parsedMax) || parsedMax < 1) {
      throw new ApiError(400, "maxHolders must be an integer >= 1.");
    }
    state.maxHolders = parsedMax;
  }

  const uniqueIds = Array.from(
    new Set((userIds || []).filter(Boolean).map((id) => String(id)))
  );
  for (const id of uniqueIds) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, `Invalid userId: ${id}`);
    }
  }

  const validUsers =
    uniqueIds.length > 0
      ? await User.find({ _id: { $in: uniqueIds }, status: "ACTIVE" })
          .select("_id")
          .lean()
      : [];
  const validSet = new Set(validUsers.map((u) => String(u._id)));
  const orderedValidIds = uniqueIds
    .filter((id) => validSet.has(id))
    .slice(0, state.maxHolders);

  const prevHolders = Array.isArray(state.holders) ? state.holders : [];
  const nextHolders = orderedValidIds.map((id, idx) => {
    const existing = prevHolders.find((h) => String(h.userId) === id);
    return {
      userId: new mongoose.Types.ObjectId(id),
      rank: idx + 1,
      metricValue: existing ? existing.metricValue : Number(metricValue) || 0,
      sampleSize: existing?.sampleSize ?? null,
      assignedDateKey: existing?.assignedDateKey || dateKey,
      assignedAt: existing?.assignedAt || now,
    };
  });

  const prevIds = prevHolders.map((h) => String(h.userId));
  const nextIds = nextHolders.map((h) => String(h.userId));
  const lineupChanged =
    prevIds.length !== nextIds.length ||
    prevIds.some((id, idx) => id !== nextIds[idx]);

  if (lineupChanged) {
    const nextIdSet = new Set(nextIds);
    const removedHolders = prevHolders.filter(
      (h) => !nextIdSet.has(String(h.userId))
    );
    const primaryNewHolderId =
      nextHolders.length > 0 ? nextHolders[0].userId : null;

    if (removedHolders.length > 0) {
      const archived = removedHolders.map((oldH) => ({
        userId: oldH.userId,
        dethronedBy: primaryNewHolderId,
        metricValue: oldH.metricValue,
        heldFromDateKey: oldH.assignedDateKey || null,
        lostOnDateKey: dateKey,
        lostAt: now,
      }));
      state.previousHolders = [
        ...(state.previousHolders || []),
        ...archived,
      ].slice(-PREVIOUS_HOLDERS_LIMIT);
    }

    await BadgeHistory.create({
      badgeSlug,
      dateKey,
      eventType: BADGE_HISTORY_EVENTS.MANUAL_SET,
      toUserIds: nextHolders.map((h) => h.userId),
      fromUserIds: removedHolders.map((h) => h.userId),
      metricSnapshot: { maxHolders: state.maxHolders },
    });
  }

  state.holders = nextHolders;
  state.lastEvaluatedDateKey = dateKey;
  await state.save();
  await syncBadgesToRedis();

  return {
    badgeSlug: state.badgeSlug,
    maxHolders: state.maxHolders,
    holders: state.holders,
    lastEvaluatedDateKey: state.lastEvaluatedDateKey,
  };
}