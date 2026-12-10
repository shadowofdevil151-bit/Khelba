import mongoose from "mongoose";
import { ApiError } from "../../../utils/ApiError.js";
import { AppLogger } from "../../../utils/logger.js";
import { runInTransaction } from "../../../utils/transaction.js";
import { User } from "../../../models/user.model.js";
import { BadgeState } from "./badgeState.model.js";
import { BadgeHistory } from "./badgeHistory.model.js";
import {
  BADGE_SLUGS,
  BADGE_HISTORY_EVENTS,
  COMPETITIVE_BADGE_PRIORITY,
  ARCHITECT_MAX_HOLDERS,
  PREVIOUS_HOLDERS_LIMIT,
  getDhakaDateKey,
} from "./badge.config.js";
import { getUserBadges, invalidateBadgeCache, syncBadgesToRedis } from "./badge.redis.js";
import { withBadgeAllocationLock } from "./badge.lock.js";
import { buildBadgeStateDiff } from "./badge.allocation.js";

export async function getUserBadgeProfile(userId) {
  return getUserBadges(userId);
}

export async function getChampionsShowcase() {
  const { getChampionsList } = await import("./badge.redis.js");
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
  removeUserId = null,
}) {
  if (badgeSlug !== BADGE_SLUGS.ARCHITECT) {
    throw new ApiError(400, "Only the Architect badge can be assigned manually.");
  }

  const lock = await withBadgeAllocationLock(async () => {
    const stateBySlug = new Map(
      (await BadgeState.find({})
        .select("badgeSlug maxHolders holders previousHolders lastEvaluatedDateKey")
        .lean())
        .map((state) => [state.badgeSlug, state])
    );
    const architectState = stateBySlug.get(BADGE_SLUGS.ARCHITECT);
    if (!architectState) throw new ApiError(404, "Architect badge state was not found.");

    const parsedMax = maxHolders === undefined || maxHolders === null
      ? ARCHITECT_MAX_HOLDERS
      : Number(maxHolders);
    if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > ARCHITECT_MAX_HOLDERS) {
      throw new ApiError(400, `maxHolders must be an integer from 1 to ${ARCHITECT_MAX_HOLDERS}.`);
    }

    if (removeUserId && !mongoose.Types.ObjectId.isValid(String(removeUserId))) {
      throw new ApiError(400, "Invalid userId.");
    }

    const previousArchitectHolders = architectState.holders || [];
    const targetWasHolder = removeUserId && previousArchitectHolders.some(
      (holder) => String(holder.userId) === String(removeUserId)
    );
    if (removeUserId && !targetWasHolder) {
      return {
        badgeSlug: BADGE_SLUGS.ARCHITECT,
        maxHolders: parsedMax,
        holders: previousArchitectHolders,
        removed: false,
      };
    }

    let requestedIds = userIds || [];
    if (removeUserId) {
      const currentIds = previousArchitectHolders.map((holder) => String(holder.userId));
      const activeUsers = await User.find({ _id: { $in: currentIds }, status: "ACTIVE" })
        .select("_id")
        .lean();
      const activeIds = new Set(activeUsers.map((user) => String(user._id)));
      requestedIds = currentIds.filter((currentId) =>
        currentId !== String(removeUserId) && activeIds.has(currentId)
      );
    }

    const uniqueIds = Array.from(new Set(requestedIds.filter(Boolean).map(String)));
    if (uniqueIds.length > ARCHITECT_MAX_HOLDERS || uniqueIds.length > parsedMax) {
      throw new ApiError(400, "The Architect holder list exceeds its configured capacity.");
    }
    for (const userId of uniqueIds) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ApiError(400, `Invalid userId: ${userId}`);
      }
    }

    const validUsers = uniqueIds.length
      ? await User.find({ _id: { $in: uniqueIds }, status: "ACTIVE" })
        .select("_id")
        .lean()
      : [];
    if (validUsers.length !== uniqueIds.length) {
      throw new ApiError(400, "All Architect holders must be active users.");
    }

    const now = new Date();
    const dateKey = getDhakaDateKey(now);
    const existingArchitectById = new Map(
      previousArchitectHolders.map((holder) => [String(holder.userId), holder])
    );
    const nextArchitectHolders = uniqueIds.map((userId, index) => {
      const previous = existingArchitectById.get(userId);
      return {
        userId: new mongoose.Types.ObjectId(userId),
        rank: index + 1,
        metricValue: previous ? previous.metricValue : Number(metricValue) || 0,
        sampleSize: previous?.sampleSize ?? null,
        assignedDateKey: previous?.assignedDateKey || dateKey,
        assignedAt: previous?.assignedAt || now,
      };
    });

    const protectedIds = new Set(uniqueIds);
    const updates = [];
    const history = [];
    let responseHolders = nextArchitectHolders;

    for (const state of stateBySlug.values()) {
      const nextHolders = state.badgeSlug === BADGE_SLUGS.ARCHITECT
        ? nextArchitectHolders
        : COMPETITIVE_BADGE_PRIORITY.includes(state.badgeSlug)
          ? (state.holders || [])
            .filter((holder) => !protectedIds.has(String(holder.userId)))
            .map((holder, index) => ({ ...holder, rank: index + 1 }))
          : null;
      if (nextHolders === null) continue;

      const diff = buildBadgeStateDiff(state, nextHolders, dateKey, now);
      if (state.badgeSlug === BADGE_SLUGS.ARCHITECT && diff.history) {
        diff.history.eventType = removeUserId
          ? BADGE_HISTORY_EVENTS.MANUAL_REMOVED
          : BADGE_HISTORY_EVENTS.MANUAL_SET;
        if (removeUserId) {
          const removedIds = new Set(diff.history.fromUserIds.map(String));
          diff.previousHolders = diff.previousHolders.map((holder) =>
            removedIds.has(String(holder.userId)) ? { ...holder, dethronedBy: null } : holder
          );
        }
      }
      if (state.badgeSlug === BADGE_SLUGS.ARCHITECT) {
        responseHolders = diff.holders;
      }

      const update = {
        holders: diff.holders,
        previousHolders: diff.previousHolders,
      };
      if (state.badgeSlug === BADGE_SLUGS.ARCHITECT) {
        update.maxHolders = parsedMax;
        update.lastEvaluatedDateKey = dateKey;
      }
      updates.push({
        updateOne: {
          filter: { _id: state._id },
          update: { $set: update },
        },
      });
      if (diff.history) history.push(diff.history);
    }

    await invalidateBadgeCache();
    await runInTransaction(async (session) => {
      await BadgeState.bulkWrite(updates, { session, ordered: true });
      if (history.length) {
        await BadgeHistory.insertMany(history, { session, ordered: true });
      }
    });

    let cacheSynced = false;
    try {
      const cacheResult = await syncBadgesToRedis({ lockHeld: true });
      cacheSynced = cacheResult.synced;
    } catch (error) {
      AppLogger.error("[Badges] Manual assignment persisted but cache refresh failed.", error, {
        component: "badge-allocation",
      });
    }

    return {
      badgeSlug: BADGE_SLUGS.ARCHITECT,
      maxHolders: parsedMax,
      holders: responseHolders,
      lastEvaluatedDateKey: dateKey,
      cacheSynced,
      ...(removeUserId ? { removed: Boolean(targetWasHolder) } : {}),
    };
  });

  if (!lock.acquired) {
    throw new ApiError(409, "Badge allocation is currently running; retry shortly.");
  }
  return lock.result;
}

export async function removeManualBadgeHolder(userId) {
  return setManualBadgeHolders({ removeUserId: userId });
}

export { PREVIOUS_HOLDERS_LIMIT };
