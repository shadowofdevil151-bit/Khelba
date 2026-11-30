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

// FIX 2: Changed isDeleted to status: "ACTIVE"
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
    status: "ACTIVE", // FIX: User model uses status, not isDeleted
  })
    .select("_id")
    .lean();
    
  return new Set(users.map((u) => String(u._id)));
}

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

// FIX 3: Use Aggregation with $limit to prevent OOM
export async function evaluateKingBadge(maxHolders, dateKey, now = new Date()) {
  const reports = await BattleReport.aggregate([
    { $match: { battle_points: { $gt: 0 } } },
    { $sort: { battle_points: -1, "battle_count.win": -1 } },
    { $limit: maxHolders * 10 } // Fetch a buffer to account for inactive users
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

export async function evaluateButcherBadge(maxHolders, dateKey, now = new Date()) {
  const windowStartUtc = getDhakaDayStartUtc(BUTCHER_WINDOW_DAYS - 1, now);
  
  // FIX 3: Sort and limit in DB
  // Inside evaluateButcherBadge
const winAgg = await BattleHistory.aggregate([
  { $match: { 
      createdAt: { $gte: windowStartUtc, $lte: now }, 
      winner: { $nin: [null, "DRAW"] }, // FIX: Explicitly exclude draws and nulls
      isForfeit: { $ne: true } 
  }},
  // ... rest of the aggregation
    { $group: { _id: "$winner", winsCount: { $sum: 1 } } },
    { $sort: { winsCount: -1 } },
    { $limit: maxHolders * 10 }
  ]);

  const activeSet = await getActiveUserIdSet(winAgg.map((w) => w._id));
  const eligibleIds = winAgg.map((w) => String(w._id)).filter((id) => activeSet.has(id));
  if (eligibleIds.length === 0) return [];

  const reports = await BattleReport.find({ user_id: { $in: eligibleIds } }).select("user_id battle_points").lean();
  const pointsByUser = new Map(reports.map((r) => [String(r.user_id), Number(r.battle_points) || 0]));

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

export async function evaluateTitanBadge(maxHolders, dateKey, now = new Date()) {
  // FIX 3: Use Aggregation with $limit
  const reports = await BattleReport.aggregate([
    { $match: { "streak.currentStreak": { $gt: 0 } } },
    { $sort: { "streak.currentStreak": -1, battle_points: -1 } },
    { $limit: maxHolders * 10 }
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

export async function evaluateDeadEyeBadge(maxHolders, dateKey, now = new Date()) {
  // FIX 3: Limit candidates to prevent N+1 query explosion
  const countsAgg = await BattleHistory.aggregate([
    { $unwind: "$players" },
    { $group: { _id: "$players", battleCount: { $sum: 1 } } },
    { $match: { battleCount: { $gte: DEADEYE_MIN_BATTLES } } },
    { $sort: { battleCount: -1 } },
    { $limit: 100 } // CRITICAL: Only evaluate top 100 most active players
  ]);

  if (countsAgg.length === 0) return [];
  const activeSet = await getActiveUserIdSet(countsAgg.map((c) => c._id));
  const eligibleIds = countsAgg.map((c) => String(c._id)).filter((id) => activeSet.has(id));
  if (eligibleIds.length === 0) return [];

  const reports = await BattleReport.find({ user_id: { $in: eligibleIds } }).select("user_id battle_points").lean();
  const pointsByUser = new Map(reports.map((r) => [String(r.user_id), Number(r.battle_points) || 0]));

  const candidates = [];
  for (const uidStr of eligibleIds) {
    const uidObj = new mongoose.Types.ObjectId(uidStr);
    const recentBattles = await BattleHistory.find({ players: uidObj })
      .sort({ createdAt: -1, _id: -1 })
      .limit(DEADEYE_MIN_BATTLES)
      .select("player_results")
      .lean();

    if (recentBattles.length < DEADEYE_MIN_BATTLES) continue;

    let totalCorrect = 0;
    let totalAnswered = 0;
    
    for (const battle of recentBattles) {
      // FIX 1: player_results is an OBJECT (dictionary), not an array!
      const playerResultsObj = battle.player_results || {};
      const myResult = playerResultsObj[uidStr];
      
      if (!myResult) continue;
      
      const correct = Number(myResult.correctAnswers ?? 0);
      const answered = Number(myResult.answeredQuestions ?? (correct + Number(myResult.wrongAnswers ?? 0)));
      
      totalCorrect += correct;
      totalAnswered += answered;
    }

    const accuracyPct = totalAnswered > 0 ? Number(((totalCorrect / totalAnswered) * 100).toFixed(2)) : 0;
    candidates.push({
      userId: uidStr,
      primaryMetric: accuracyPct,
      secondaryMetric: pointsByUser.get(uidStr) ?? 0,
      sampleSize: DEADEYE_MIN_BATTLES,
    });
  }

  return selectTopHolders(candidates, maxHolders, dateKey, now);
}

// ... (Keep applyBadgeDiff and evaluateAllAutomaticBadges exactly as they are) ...

/**
 * 3. TITAN: Highest currentStreak directly from BattleReport.
 */
export async function evaluateTitanBadge(maxHolders, dateKey, now = new Date()) {
  const reports = await BattleReport.find({
    "streak.currentStreak": { $gt: 0 },
  })
    .select("user_id streak.currentStreak battle_points")
    .lean();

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
 * 4. DEADEYE: Hard eligibility threshold of >= 50 battles.
 * Evaluates each eligible player's latest 50 battles and ranks by highest accuracy (%).
 */
export async function evaluateDeadEyeBadge(
  maxHolders,
  dateKey,
  now = new Date()
) {
  // Find users who have at least 50 battles recorded in BattleHistory
  const countsAgg = await BattleHistory.aggregate([
    { $unwind: "$players" },
    {
      $group: {
        _id: "$players",
        battleCount: { $sum: 1 },
      },
    },
    {
      $match: {
        battleCount: { $gte: DEADEYE_MIN_BATTLES },
      },
    },
  ]);

  if (countsAgg.length === 0) return [];

  const activeSet = await getActiveUserIdSet(countsAgg.map((c) => c._id));
  const eligibleIds = countsAgg
    .map((c) => String(c._id))
    .filter((id) => activeSet.has(id));

  if (eligibleIds.length === 0) return [];

  const reports = await BattleReport.find({
    user_id: { $in: eligibleIds },
  })
    .select("user_id battle_points")
    .lean();

  const pointsByUser = new Map(
    reports.map((r) => [String(r.user_id), Number(r.battle_points) || 0])
  );

  const candidates = [];

  for (const uidStr of eligibleIds) {
    const uidObj = new mongoose.Types.ObjectId(uidStr);

    // Fetch latest 50 battles for this user
    const recentBattles = await BattleHistory.find({ players: uidObj })
      .sort({ createdAt: -1, _id: -1 })
      .limit(DEADEYE_MIN_BATTLES)
      .select("player_results")
      .lean();

    if (recentBattles.length < DEADEYE_MIN_BATTLES) continue;

    let totalCorrect = 0;
    let totalAnswered = 0;

    for (const battle of recentBattles) {
      const results = Array.isArray(battle.player_results)
        ? battle.player_results
        : [];
      const myResult = results.find(
        (pr) => String(pr.user_id ?? pr.userId) === uidStr
      );
      if (!myResult) continue;

      const correct = Number(myResult.correctAnswers ?? myResult.correct ?? 0);
      const answered = Number(
        myResult.answeredQuestions ??
          myResult.answered ??
          (correct + Number(myResult.wrongAnswers ?? myResult.wrong ?? 0))
      );

      totalCorrect += correct;
      totalAnswered += answered;
    }

    const accuracyPct =
      totalAnswered > 0
        ? Number(((totalCorrect / totalAnswered) * 100).toFixed(2))
        : 0;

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
export async function applyBadgeDiff(
  badgeStateDoc,
  nextHolders,
  dateKey,
  now = new Date()
) {
  const prevHolders = Array.isArray(badgeStateDoc.holders)
    ? badgeStateDoc.holders
    : [];

  const prevIds = prevHolders.map((h) => String(h.userId));
  const nextIds = nextHolders.map((h) => String(h.userId));

  const lineupChanged =
    prevIds.length !== nextIds.length ||
    prevIds.some((id, idx) => id !== nextIds[idx]);

  if (!lineupChanged) {
    // Still refresh metricValues/ranks & lastEvaluatedDateKey without spamming BadgeHistory
    badgeStateDoc.holders = nextHolders;
    badgeStateDoc.lastEvaluatedDateKey = dateKey;
    await badgeStateDoc.save();
    return { changed: false, eventType: null };
  }

  const nextIdSet = new Set(nextIds);
  const removedHolders = prevHolders.filter(
    (h) => !nextIdSet.has(String(h.userId))
  );

  const primaryNewHolderId =
    nextHolders.length > 0 ? nextHolders[0].userId : null;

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

  const states = await BadgeState.find({
    badgeSlug: { $ne: BADGE_SLUGS.ARCHITECT },
  });

  const summary = {};

  for (const state of states) {
    let nextHolders = [];

    switch (state.badgeSlug) {
      case BADGE_SLUGS.KING:
        nextHolders = await evaluateKingBadge(state.maxHolders, dateKey, now);
        break;
      case BADGE_SLUGS.BUTCHER:
        nextHolders = await evaluateButcherBadge(
          state.maxHolders,
          dateKey,
          now
        );
        break;
      case BADGE_SLUGS.TITAN:
        nextHolders = await evaluateTitanBadge(state.maxHolders, dateKey, now);
        break;
      case BADGE_SLUGS.DEADEYE:
        nextHolders = await evaluateDeadEyeBadge(
          state.maxHolders,
          dateKey,
          now
        );
        break;
      default:
        continue;
    }

    const diffResult = await applyBadgeDiff(state, nextHolders, dateKey, now);
    summary[state.badgeSlug] = {
      ...diffResult,
      holdersCount: nextHolders.length,
    };
  }

  return { dateKey, summary };
}