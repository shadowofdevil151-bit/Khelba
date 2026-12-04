import mongoose from "mongoose";
import {
  BADGE_HISTORY_EVENTS,
  PREVIOUS_HOLDERS_LIMIT,
} from "./badge.config.js";

export function allocateBadgeCandidates({
  priority,
  candidatesBySlug,
  maxHoldersBySlug,
  reservedUserIds = [],
}) {
  const assignedUserIds = new Set(reservedUserIds.map(String));
  const assignments = new Map();

  for (const badgeSlug of priority) {
    const maxHolders = Math.max(0, Number(maxHoldersBySlug[badgeSlug]) || 0);
    const selected = [];
    if (maxHolders === 0) {
      assignments.set(badgeSlug, selected);
      continue;
    }
    for (const candidate of candidatesBySlug.get(badgeSlug) || []) {
      const userId = String(candidate.userId);
      if (!userId || assignedUserIds.has(userId)) continue;
      selected.push({ ...candidate, rank: selected.length + 1 });
      assignedUserIds.add(userId);
      if (selected.length >= maxHolders) break;
    }
    assignments.set(badgeSlug, selected);
  }

  return assignments;
}

export function buildBadgeStateDiff(badgeState, nextHolders, dateKey, now = new Date()) {
  const previousHolders = Array.isArray(badgeState.holders) ? badgeState.holders : [];
  const previousIds = previousHolders.map((holder) => String(holder.userId));
  const nextWithAssignments = nextHolders.map((holder) => {
    const existing = previousHolders.find(
      (previous) => String(previous.userId) === String(holder.userId)
    );
    return {
      ...holder,
      assignedDateKey: existing?.assignedDateKey || holder.assignedDateKey || dateKey,
      assignedAt: existing?.assignedAt || holder.assignedAt || now,
    };
  });
  const nextIds = nextWithAssignments.map((holder) => String(holder.userId));
  const lineupChanged = previousIds.length !== nextIds.length
    || previousIds.some((userId, index) => userId !== nextIds[index]);
  const nextIdSet = new Set(nextIds);
  const removedHolders = previousHolders.filter(
    (holder) => !nextIdSet.has(String(holder.userId))
  );
  const primaryNewHolderId = nextWithAssignments[0]?.userId || null;

  const previousHistory = Array.isArray(badgeState.previousHolders)
    ? badgeState.previousHolders
    : [];
  const previousHolderHistory = lineupChanged && removedHolders.length > 0
    ? [
      ...previousHistory,
      ...removedHolders.map((holder) => ({
        userId: holder.userId,
        dethronedBy: primaryNewHolderId,
        metricValue: holder.metricValue,
        heldFromDateKey: holder.assignedDateKey || null,
        lostOnDateKey: dateKey,
        lostAt: now,
      })),
    ].slice(-PREVIOUS_HOLDERS_LIMIT)
    : previousHistory;

  let eventType = null;
  if (lineupChanged) {
    eventType = nextWithAssignments.length === 0
      ? BADGE_HISTORY_EVENTS.VACATED
      : previousHolders.length > 0
        ? BADGE_HISTORY_EVENTS.DETHRONED
        : BADGE_HISTORY_EVENTS.AWARDED;
  }

  return {
    holders: nextWithAssignments,
    previousHolders: previousHolderHistory,
    lineupChanged,
    history: eventType
      ? {
        badgeSlug: badgeState.badgeSlug,
        dateKey,
        eventType,
        toUserIds: nextWithAssignments.map((holder) => holder.userId),
        fromUserIds: removedHolders.map((holder) => holder.userId),
        metricSnapshot: nextWithAssignments[0]
          ? {
            metricValue: nextWithAssignments[0].metricValue,
            sampleSize: nextWithAssignments[0].sampleSize ?? null,
          }
          : null,
      }
      : null,
  };
}

export function createBadgeHolder({
  userId,
  rank,
  metricValue,
  sampleSize = null,
  dateKey,
  now,
}) {
  return {
    userId: new mongoose.Types.ObjectId(String(userId)),
    rank,
    metricValue,
    sampleSize,
    assignedDateKey: dateKey,
    assignedAt: now,
  };
}
