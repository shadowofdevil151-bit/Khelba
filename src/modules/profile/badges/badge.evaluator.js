import mongoose from "mongoose";
import { BadgeState } from "./badgeState.model.js";
import { BadgeHistory } from "./badgeHistory.model.js";
import { User } from "../../../models/user.model.js";
import { BattleReport } from "../../../models/battleReport.model.js";
import { BattleHistory } from "../../../models/battleHistory.model.js";
import {
  BADGE_SLUGS,
  BADGE_HISTORY_EVENTS,
  DEFAULT_BADGE_DEFINITIONS,
  BUTCHER_WINDOW_DAYS,
  DEADEYE_MIN_BATTLES,
  PREVIOUS_HOLDERS_LIMIT,
  getDhakaDateKey,
  getDhakaDayStartUtc,
} from "./badge.config.js";

/**
 * Ensures all 5 default BadgeState documents exist in MongoDB.
 */
export async function ensureDefaultBadgeStates() {
  for (const def of DEFAULT_BADGE_DEFINITIONS) {
    await BadgeState.updateOne(
      { badgeSlug: def.badgeSlug },
      {
        $setOnInsert: {
          badgeSlug: def.badgeSlug,
          maxHolders: def.maxHolders,
          evaluationMetric: def.evaluationMetric,
          evaluationProcess: def.evaluationProcess,
          holders: [],
          previousHolders: [],
          lastEvaluatedDateKey: null,
        },
      },
      { upsert: true }
    );
  }
}

/**
 * Returns a Set of valid ACTIVE userId strings so banned/restricted accounts
 * don't hold crowns. (User model uses `status`, not `isDeleted`.)
 */
async function getActiveUserIdSet(candidateIds) {
  const uniqueIds = Array.from(
    new Set(
      (candidateIds || [])
        .filter((id) => id && mongoose.Types.ObjectId.isValid(String(id)))
        .map((id) => String(id))
    )
  );
  if (uniqueIds.length === 0) return new Set();

  const users = await User.find({
    _id: { $in: uniqueIds },
    status: "ACTIVE",
  })
    .select("_id")
    .lean();

  return new Set(users.map((u) => String(u._id)));
}

/**
 * Sorts candidates deterministically and returns top `maxHolders` entries.
 * Tie-break: primaryMetric desc -> secondaryMetric desc -> userId lexicographic asc.
 */
function selectTopHolders(candidates, maxHolders, dateKey, now = new Date()) {
  const sorted = [...candidates].sort((a, b) => {
    if (b.primaryMetric !== a.primaryMetric) return b.primaryMetric - a.primaryMetric;
    const secA = a.secondaryMetric ?? 0;
    const secB = b.secondaryMetric ?? 0;
    if (secB !== secA) return secB - secA;
    return String(a.userId).localeCompare(String(b.userId));
  });

  return sorted.slice(0, maxHolders).map((item, idx) => ({
    userId: new mongoose.Types.ObjectId(String(item.userId)),
    rank: idx + 1,
    metricValue: item.primaryMetric,
    sampleSize: item.sampleSize ?? null,
    assignedDateKey: dateKey,
    assignedAt: now,
  }));
}

/**
 * KING: Highest all-time lifetime battle_points from BattleReport.
 */
export async function evaluateKingBadge(maxHolders, dateKey, now = new Date()) {
  const reports = await BattleReport.aggregate([
    { $match: { battle_points: { $gt: 0 } } },
    { $sort: { battle_points: -1, "battle_count.win": -1 } },
    { $limit: maxHolders * 10 },
  ]);

  const activeSet = await getActiveUserIdSet(reports.map((r) => r.user_id));
  const candidates = reports
    .filter((r) => activeSet.has(String(r.user_id)))
    .map((r) => ({
      userId: String(r.user_id),
      primaryMetric: Number(r.battle_points) || 0,
      secondaryMetric: Number(r.battle_count?.win) || 0,
      sampleSize: null,
    }));

  return selectTopHolders(candidates, maxHolders, dateKey, now);
}

/**
 * BUTCHER: Most match wins in the rolling last 7 days (Asia/Dhaka).
 * Draws and forfeits are excluded.
 */
export async function evaluateButcherBadge(maxHolders, dateKey, now = new Date()) {
  const windowStartUtc = getDhakaDayStartUtc(BUTCHER_WINDOW_DAYS - 1, now);

  const winAgg = await BattleHistory.aggregate([
    {
      $match: {
        createdAt: { $gte: windowStartUtc, $lte: now },
        winner: { $nin: [null, "DRAW"] },
        isForfeit: { $ne: true },
      },
    },
    { $group: { _id: "$winner", winsCount: { $sum: 1 } } },
    { $sort: { winsCount: -1 } },
    { $limit: maxHolders * 10 },
  ]);

  const activeSet = await getActiveUserIdSet(winAgg.map((w) => w._id));
  const eligibleIds = winAgg.map((w) => String(w._id)).filter((id) => activeSet.has(id));
  if (eligibleIds.length === 0) return [];

  const reports = await BattleReport.find({ user_id: { $in: eligibleIds } })
    .select("user_id battle_points")
    .lean();
  const pointsByUser = new Map(
    reports.map((r) => [String(r.user_id), Number(r.battle_points) || 0])
  );

  const candidates = winAgg
    .filter((w) => activeSet.has(String(w._id)))
    .map((w) => {
      const uid = String(w._id);
      return {
        userId: uid,
        primaryMetric: Number(w.winsCount) || 0,
        secondaryMetric: pointsByUser.get(uid) ?? 0,
        sampleSize: Number(w.winsCount) || 0,
      };
    });

  return selectTopHolders(candidates, maxHolders, dateKey, now);
}

/**
 * TITAN: Highest currentStreak directly from BattleReport.
 */
export async function evaluateTitanBadge(maxHolders, dateKey, now = new Date()) {
  const reports = await BattleReport.aggregate([
    { $match: { "streak.currentStreak": { $gt: 0 } } },
    { $sort: { "streak.currentStreak": -1, battle_points: -1 } },
    { $limit: maxHolders * 10 },
  ]);

  const activeSet = await getActiveUserIdSet(reports.map((r) => r.user_id));
  const candidates = reports
    .filter((r) => activeSet.has(String(r.user_id)))
    .map((r) => ({
      userId: String(r.user_id),
      primaryMetric: Number(r.streak?.currentStreak) || 0,
      secondaryMetric: Number(r.battle_points) || 0,
      sampleSize: null,
    }));

  return selectTopHolders(candidates, maxHolders, dateKey, now);
}

/**
 * DEADEYE: Highest accuracy across the latest 50 battles (>= 50 battles required).
 * Only the top 100 most-active players are evaluated to prevent an N+1 explosion.
 * NOTE: player_results is stored as an OBJECT keyed by userId (not an array).
 */
export async function evaluateDeadEyeBadge(maxHolders, dateKey, now = new Date()) {
  const countsAgg = await BattleHistory.aggregate([
    { $unwind: "$players" },
    { $group: { _id: "$players", battleCount: { $sum: 1 } } },
    { $match: { battleCount: { $gte: DEADEYE_MIN_BATTLES } } },
    { $sort: { battleCount: -1 } },
    { $limit: 100 },
  ]);

  if (countsAgg.length === 0) return [];
  const activeSet = await getActiveUserIdSet(countsAgg.map((c) => c._id));
  const eligibleIds = countsAgg.map((c) => String(c._id)).filter((id) => activeSet.has(id));
  if (eligibleIds.length === 0) return [];

  const reports = await BattleReport.find({ user_id: { $in: eligibleIds } })
    .select("user_id battle_points")
    .lean();
  const pointsByUser = new Map(
    reports.map((r) => [String(r.user_id), Number(r.battle_points) || 0])
  );

  const candidates = [];
  // NEW CODE:
  // 1. Fetch all users' battles in PARALLEL using Promise.all
  const battleQueries = eligibleIds.map(async (uidStr) => {
    const uidObj = new mongoose.Types.ObjectId(uidStr);
    const recentBattles = await BattleHistory.find({ players: uidObj })
      .sort({ createdAt: -1, _id: -1 })
      .limit(DEADEYE_MIN_BATTLES)
      .select("player_results")
      .lean();
    return { uidStr, recentBattles };
  });
  const results = await Promise.all(battleQueries);

  // 2. Process the results in memory
  for (const { uidStr, recentBattles } of results) {
    if (recentBattles.length < DEADEYE_MIN_BATTLES) continue;
    // ... (keep the rest of the calculation logic exactly the same)

    let totalCorrect = 0;
    let totalAnswered = 0;

    for (const battle of recentBattles) {
      const playerResultsObj = battle.player_results || {};
      const myResult = playerResultsObj[uidStr];
      if (!myResult) continue;

      const correct = Number(myResult.correctAnswers ?? 0);
      const answered = Number(
        myResult.answeredQuestions ?? (correct + Number(myResult.wrongAnswers ?? 0))
      );

      totalCorrect += correct;
      totalAnswered += answered;
    }

    const accuracyPct =
      totalAnswered > 0 ? Number(((totalCorrect / totalAnswered) * 100).toFixed(2)) : 0;

    candidates.push({
      userId: uidStr,
      primaryMetric: accuracyPct,
      secondaryMetric: pointsByUser.get(uidStr) ?? 0,
      sampleSize: DEADEYE_MIN_BATTLES,
    });
  }

  return selectTopHolders(candidates, maxHolders, dateKey, now);
}

/**
 * Compares existing holders vs newly computed holders, updates BadgeState,
 * and writes BadgeHistory only if the holder lineup changed.
 */
export async function applyBadgeDiff(badgeStateDoc, nextHolders, dateKey, now = new Date()) {
  const prevHolders = Array.isArray(badgeStateDoc.holders) ? badgeStateDoc.holders : [];
  const prevIds = prevHolders.map((h) => String(h.userId));
  const nextIds = nextHolders.map((h) => String(h.userId));

  const lineupChanged =
    prevIds.length !== nextIds.length || prevIds.some((id, idx) => id !== nextIds[idx]);

  if (!lineupChanged) {
    badgeStateDoc.holders = nextHolders;
    badgeStateDoc.lastEvaluatedDateKey = dateKey;
    await badgeStateDoc.save();
    return { changed: false, eventType: null };
  }

  const nextIdSet = new Set(nextIds);
  const removedHolders = prevHolders.filter((h) => !nextIdSet.has(String(h.userId)));
  const primaryNewHolderId = nextHolders.length > 0 ? nextHolders[0].userId : null;

  if (removedHolders.length > 0) {
    const newPreviousEntries = removedHolders.map((oldH) => ({
      userId: oldH.userId,
      dethronedBy: primaryNewHolderId,
      metricValue: oldH.metricValue,
      heldFromDateKey: oldH.assignedDateKey || null,
      lostOnDateKey: dateKey,
      lostAt: now,
    }));
    badgeStateDoc.previousHolders = [
      ...(badgeStateDoc.previousHolders || []),
      ...newPreviousEntries,
    ].slice(-PREVIOUS_HOLDERS_LIMIT);
  }

  let eventType = BADGE_HISTORY_EVENTS.AWARDED;
  if (nextHolders.length === 0 && prevHolders.length > 0) {
    eventType = BADGE_HISTORY_EVENTS.VACATED;
  } else if (prevHolders.length > 0 && nextHolders.length > 0) {
    eventType = BADGE_HISTORY_EVENTS.DETHRONED;
  }

  badgeStateDoc.holders = nextHolders;
  badgeStateDoc.lastEvaluatedDateKey = dateKey;
  await badgeStateDoc.save();

  await BadgeHistory.create({
    badgeSlug: badgeStateDoc.badgeSlug,
    dateKey,
    eventType,
    toUserIds: nextHolders.map((h) => h.userId),
    fromUserIds: removedHolders.map((h) => h.userId),
    metricSnapshot:
      nextHolders.length > 0
        ? {
          metricValue: nextHolders[0].metricValue,
          sampleSize: nextHolders[0].sampleSize ?? null,
        }
        : null,
  });

  return { changed: true, eventType };
}

/**
 * Evaluates all automatic badges (King, Butcher, Titan, DeadEye).
 * Skips Architect (manual/system-controlled).
 */
export async function evaluateAllAutomaticBadges(now = new Date()) {
  await ensureDefaultBadgeStates();
  const dateKey = getDhakaDateKey(now);

  const states = await BadgeState.find({ badgeSlug: { $ne: BADGE_SLUGS.ARCHITECT } });
  const summary = {};

  for (const state of states) {
    let nextHolders = [];

    switch (state.badgeSlug) {
      case BADGE_SLUGS.KING:
        nextHolders = await evaluateKingBadge(state.maxHolders, dateKey, now);
        break;
      case BADGE_SLUGS.BUTCHER:
        nextHolders = await evaluateButcherBadge(state.maxHolders, dateKey, now);
        break;
      case BADGE_SLUGS.TITAN:
        nextHolders = await evaluateTitanBadge(state.maxHolders, dateKey, now);
        break;
      case BADGE_SLUGS.DEADEYE:
        nextHolders = await evaluateDeadEyeBadge(state.maxHolders, dateKey, now);
        break;
      default:
        continue;
    }

    const diffResult = await applyBadgeDiff(state, nextHolders, dateKey, now);
    summary[state.badgeSlug] = { ...diffResult, holdersCount: nextHolders.length };
  }

  return { dateKey, summary };
}