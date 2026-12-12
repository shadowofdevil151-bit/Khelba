// src/modules/profile/badges/badge.evaluator.js

import mongoose from "mongoose";
import { BadgeState } from "./badgeState.model.js";
import { BadgeHistory } from "./badgeHistory.model.js";
import { User } from "../../../models/user.model.js";
import { BattleReport } from "../../../models/battleReport.model.js";
import { BattleHistory } from "../../../models/battleHistory.model.js";
import { runInTransaction } from "../../../utils/transaction.js";
import { isStreakActive } from "../../../utils/streak.js";
import {
  BADGE_SLUGS,
  COMPETITIVE_BADGE_PRIORITY,
  DEFAULT_BADGE_DEFINITIONS,
  BUTCHER_WINDOW_DAYS,
  DEADEYE_MIN_BATTLES,
  getDhakaDateKey,
  getDhakaDayStartUtc,
} from "./badge.config.js";
import {
  allocateBadgeCandidates,
  buildBadgeStateDiff,
  createBadgeHolder,
} from "./badge.allocation.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const activeUserLookup = (userIdExpression, as = "activeUser") => ({
  $lookup: {
    from: User.collection.name,
    let: { badgeUserId: userIdExpression },
    pipeline: [
      {
        $match: {
          $expr: {
            $and: [
              { $eq: ["$_id", "$$badgeUserId"] },
              { $eq: ["$status", "ACTIVE"] },
            ],
          },
        },
      },
      { $project: { _id: 1 } },
    ],
    as,
  },
});

const hasActiveUser = (field = "activeUser") => ({
  $match: { $expr: { $gt: [{ $size: `$${field}` }, 0] } },
});

const toObjectIds = (ids) => ids
  .filter((id) => mongoose.Types.ObjectId.isValid(String(id)))
  .map((id) => new mongoose.Types.ObjectId(String(id)));

const safeCandidateLimit = (limit) => Math.max(1, Number(limit) || 1);

/**
 * Ensures all default BadgeState documents exist with one unordered write.
 */
export async function ensureDefaultBadgeStates() {
  try {
    await BadgeState.bulkWrite(
      DEFAULT_BADGE_DEFINITIONS.map((definition) => {
        const update = {
          $setOnInsert: {
            badgeSlug: definition.badgeSlug,
            maxHolders: definition.maxHolders,
            evaluationMetric: definition.evaluationMetric,
            evaluationProcess: definition.evaluationProcess,
            holders: [],
            previousHolders: [],
            lastEvaluatedDateKey: null,
          },
        };
        if (definition.badgeSlug === BADGE_SLUGS.ARCHITECT) {
          update.$set = { maxHolders: definition.maxHolders };
          delete update.$setOnInsert.maxHolders;
        }
        return {
          updateOne: {
            filter: { badgeSlug: definition.badgeSlug },
            update,
            upsert: true,
          },
        };
      }),
      { ordered: false }
    );
  } catch (error) {
    const writeErrors = error.writeErrors || [];
    const onlyDuplicateKeys = writeErrors.length > 0
      ? writeErrors.every((entry) => entry.code === 11000)
      : error.code === 11000;
    if (!onlyDuplicateKeys) throw error;
    const existingCount = await BadgeState.countDocuments({
      badgeSlug: { $in: DEFAULT_BADGE_DEFINITIONS.map((definition) => definition.badgeSlug) },
    });
    if (existingCount !== DEFAULT_BADGE_DEFINITIONS.length) throw error;
  }
}

function selectTopHolders(candidates, maxHolders, dateKey, now = new Date()) {
  const sorted = [...candidates].sort((a, b) => {
    if (b.primaryMetric !== a.primaryMetric) return b.primaryMetric - a.primaryMetric;
    const secondaryA = a.secondaryMetric ?? 0;
    const secondaryB = b.secondaryMetric ?? 0;
    if (secondaryB !== secondaryA) return secondaryB - secondaryA;
    return String(a.userId).localeCompare(String(b.userId));
  });
  return sorted.slice(0, safeCandidateLimit(maxHolders)).map((item, index) =>
    createBadgeHolder({
      userId: item.userId,
      rank: index + 1,
      metricValue: item.primaryMetric,
      sampleSize: item.sampleSize ?? null,
      dateKey,
      now,
    })
  );
}

/**
 * KING: Highest all-time lifetime battle_points across active users.
 */
export async function evaluateKingBadge(maxHolders, dateKey, now = new Date()) {
  const reports = await BattleReport.aggregate([
    { $match: { battle_points: { $gt: 0 } } },
    { $sort: { battle_points: -1, "battle_count.win": -1, user_id: 1 } },
    activeUserLookup("$user_id"),
    hasActiveUser(),
    { $limit: safeCandidateLimit(maxHolders) },
    {
      $project: {
        user_id: 1,
        battle_points: 1,
        "battle_count.win": 1,
      },
    },
  ]);
  return selectTopHolders(
    reports.map((report) => ({
      userId: report.user_id,
      primaryMetric: Number(report.battle_points) || 0,
      secondaryMetric: Number(report.battle_count?.win) || 0,
      sampleSize: null,
    })),
    maxHolders,
    dateKey,
    now
  );
}

/**
 * BUTCHER/KILLER: Most unique active opponents defeated in the configured
 * rolling period. Draws, forfeits, malformed matches and self-matches
 * do not contribute. Bots are now considered valid opponents to be defeated,
 * but bots themselves are excluded from winning the badge.
 */
export async function evaluateButcherBadge(maxHolders, dateKey, now = new Date()) {
  const windowStartUtc = getDhakaDayStartUtc(BUTCHER_WINDOW_DAYS - 1, now);
  const results = await BattleHistory.aggregate([
    {
      $match: {
        createdAt: { $gte: windowStartUtc, $lte: now },
        winner: { $nin: [null, "DRAW"] },
        isForfeit: { $ne: true },
        "players.1": { $exists: true },
      },
    },
    {
      $match: {
        $expr: {
          $and: [
            { $eq: [{ $size: "$players" }, 2] },
            { $ne: [{ $arrayElemAt: ["$players", 0] }, { $arrayElemAt: ["$players", 1] }] },
          ],
        },
      },
    },
    {
      $addFields: {
        winnerId: {
          $convert: { input: "$winner", to: "objectId", onError: null, onNull: null },
        },
      },
    },
    {
      $match: {
        $expr: {
          $and: [
            { $ne: ["$winnerId", null] },
            { $in: ["$winnerId", "$players"] },
            // 🚀 NEW: Ensures the winner is NOT the bot itself
            { $ne: ["$winnerId", "$botuserid"] },
          ],
        },
      },
    },
    { $unwind: "$players" },
    { $match: { $expr: { $ne: ["$players", "$winnerId"] } } },
    {
      $group: {
        _id: { winnerId: "$winnerId", defeatedUserId: "$players" },
      },
    },
    activeUserLookup("$_id.winnerId", "activeWinner"),
    hasActiveUser("activeWinner"),
    activeUserLookup("$_id.defeatedUserId", "activeDefeated"),
    hasActiveUser("activeDefeated"),
    {
      $group: {
        _id: "$_id.winnerId",
        uniqueDefeats: { $sum: 1 },
      },
    },
    {
      $lookup: {
        from: BattleReport.collection.name,
        let: { badgeUserId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$user_id", "$$badgeUserId"] } } },
          { $project: { battle_points: 1, _id: 0 } },
          { $limit: 1 },
        ],
        as: "battleReport",
      },
    },
    {
      $project: {
        userId: "$_id",
        primaryMetric: "$uniqueDefeats",
        secondaryMetric: {
          $ifNull: [{ $arrayElemAt: ["$battleReport.battle_points", 0] }, 0],
        },
        sampleSize: "$uniqueDefeats",
      },
    },
    { $sort: { primaryMetric: -1, secondaryMetric: -1, userId: 1 } },
    { $limit: safeCandidateLimit(maxHolders) },
  ], { allowDiskUse: true });
  return selectTopHolders(results, maxHolders, dateKey, now);
}

/**
 * TITAN: Highest active currentStreak. Stale stored streaks are excluded.
 */
export async function evaluateTitanBadge(maxHolders, dateKey, now = new Date()) {
  const lowerDate = getDhakaDateKey(new Date(now.getTime() - (2 * DAY_MS)));
  const upperDate = getDhakaDateKey(new Date(now.getTime() + DAY_MS));
  const reports = await BattleReport.aggregate([
    {
      $match: {
        "streak.currentStreak": { $gt: 0 },
        "streak.lastMatchDate": { $gte: lowerDate, $lte: upperDate },
      },
    },
    { $sort: { "streak.currentStreak": -1, battle_points: -1, user_id: 1 } },
    activeUserLookup("$user_id"),
    hasActiveUser(),
    {
      $project: {
        user_id: 1,
        battle_points: 1,
        streak: 1,
      },
    },
  ]);
  const candidates = reports
    .filter((report) => isStreakActive(
      report.streak,
      now,
      report.streak?.timezone || "Asia/Dhaka"
    ))
    .map((report) => ({
      userId: report.user_id,
      primaryMetric: Number(report.streak?.currentStreak) || 0,
      secondaryMetric: Number(report.battle_points) || 0,
      sampleSize: null,
    }));
  return selectTopHolders(candidates, maxHolders, dateKey, now);
}

/**
 * DEADEYE: Highest accuracy over the latest configured battles. The numerator,
 * denominator and minimum activity threshold match the existing calculation.
 */
export async function evaluateDeadEyeBadge(maxHolders, dateKey, now = new Date()) {
  const countsAgg = await BattleHistory.aggregate([
    { $unwind: "$players" },
    { $group: { _id: "$players", battleCount: { $sum: 1 } } },
    { $match: { battleCount: { $gte: DEADEYE_MIN_BATTLES } } },
    { $sort: { battleCount: -1, _id: 1 } },
  ]);
  if (countsAgg.length === 0) return [];
  const activeIds = await User.find({
    _id: { $in: countsAgg.map((candidate) => candidate._id) },
    status: "ACTIVE",
  }).select("_id").lean();
  const eligibleIds = new Set(activeIds.map((user) => String(user._id)));
  const candidateIds = countsAgg
    .map((candidate) => String(candidate._id))
    .filter((userId) => eligibleIds.has(userId));
  if (candidateIds.length === 0) return [];
  const reports = await BattleReport.find({ user_id: { $in: toObjectIds(candidateIds) } })
    .select("user_id battle_points")
    .lean();
  const pointsByUser = new Map(
    reports.map((report) => [String(report.user_id), Number(report.battle_points) || 0])
  );
  const eligibleObjectIds = toObjectIds(candidateIds);
  // 🚀 OPTIMIZATION: Replaced $push + $slice with $topN.
  // The old method accumulated ALL battles in RAM before slicing.
  // $topN uses a bounded heap in MongoDB's C++ engine, keeping RAM usage strictly limited to 50 items per user.
  const battlesByUser = await BattleHistory.aggregate([
    { $match: { players: { $in: eligibleObjectIds } } },
    { $unwind: "$players" },
    { $match: { players: { $in: eligibleObjectIds } } },
    {
      $group: {
        _id: "$players",
        battles: {
          $topN: {
            n: DEADEYE_MIN_BATTLES,
            sortBy: { createdAt: -1, _id: -1 },
            output: { player_results: "$player_results" }
          }
        }
      }
    }
  ]);
  const battlesMap = new Map(
    battlesByUser.map((document) => [String(document._id), document.battles])
  );
  const candidates = [];
  for (const userId of candidateIds) {
    const recentBattles = battlesMap.get(userId) || [];
    if (recentBattles.length < DEADEYE_MIN_BATTLES) continue;
    let totalCorrect = 0;
    let totalAnswered = 0;
    for (const battle of recentBattles) {
      const result = battle.player_results?.[userId];
      if (!result) continue;
      const correct = Number(result.correctAnswers ?? 0);
      const answered = Number(
        result.answeredQuestions ?? (correct + Number(result.wrongAnswers ?? 0))
      );
      totalCorrect += correct;
      totalAnswered += answered;
    }
    candidates.push({
      userId,
      primaryMetric: totalAnswered > 0
        ? Number(((totalCorrect / totalAnswered) * 100).toFixed(2))
        : 0,
      secondaryMetric: pointsByUser.get(userId) ?? 0,
      sampleSize: DEADEYE_MIN_BATTLES,
    });
  }
  return selectTopHolders(candidates, maxHolders, dateKey, now);
}

const evaluateCandidatesBySlug = {
  [BADGE_SLUGS.KING]: evaluateKingBadge,
  [BADGE_SLUGS.BUTCHER]: evaluateButcherBadge,
  [BADGE_SLUGS.DEADEYE]: evaluateDeadEyeBadge,
  [BADGE_SLUGS.TITAN]: evaluateTitanBadge,
};

async function persistAutomaticAllocation(states, allocations, dateKey, now) {
  const updates = [];
  const history = [];
  const summary = {};
  for (const state of states) {
    if (state.badgeSlug === BADGE_SLUGS.ARCHITECT) continue;
    const nextHolders = allocations.get(state.badgeSlug) || [];
    const diff = buildBadgeStateDiff(state, nextHolders, dateKey, now);
    updates.push({
      updateOne: {
        filter: { _id: state._id },
        update: {
          $set: {
            holders: diff.holders,
            previousHolders: diff.previousHolders,
            lastEvaluatedDateKey: dateKey,
          },
        },
      },
    });
    if (diff.history) history.push(diff.history);
    summary[state.badgeSlug] = {
      changed: diff.lineupChanged,
      holdersCount: diff.holders.length,
    };
  }
  await runInTransaction(async (session) => {
    if (updates.length) {
      await BadgeState.bulkWrite(updates, { session, ordered: true });
    }
    if (history.length) {
      await BadgeHistory.insertMany(history, { session, ordered: true });
    }
  });
  return summary;
}

/**
 * Calculates all automated badge candidates once, allocates them by priority,
 * and commits the complete assignment set and audit changes atomically.
 */
export async function evaluateAllAutomaticBadges(now = new Date()) {
  await ensureDefaultBadgeStates();
  const dateKey = getDhakaDateKey(now);
  const states = await BadgeState.find({})
    .select("badgeSlug maxHolders holders previousHolders")
    .lean();
  const stateBySlug = new Map(states.map((state) => [state.badgeSlug, state]));
  const architectHolders = stateBySlug.get(BADGE_SLUGS.ARCHITECT)?.holders || [];
  const reservedUserIds = architectHolders.map((holder) => String(holder.userId));
  const maxHoldersBySlug = {};
  const candidatesBySlug = new Map();
  let higherPriorityCapacity = reservedUserIds.length;
  for (const badgeSlug of COMPETITIVE_BADGE_PRIORITY) {
    const state = stateBySlug.get(badgeSlug);
    if (!state) continue;
    const capacity = safeCandidateLimit(state.maxHolders);
    const candidateLimit = capacity + higherPriorityCapacity;
    const evaluate = evaluateCandidatesBySlug[badgeSlug];
    candidatesBySlug.set(
      badgeSlug,
      await evaluate(candidateLimit, dateKey, now)
    );
    maxHoldersBySlug[badgeSlug] = capacity;
    higherPriorityCapacity += capacity;
  }
  const allocations = allocateBadgeCandidates({
    priority: COMPETITIVE_BADGE_PRIORITY,
    candidatesBySlug,
    maxHoldersBySlug,
    reservedUserIds,
  });
  for (const [badgeSlug, holders] of allocations) {
    allocations.set(
      badgeSlug,
      holders.map((holder, index) => ({ ...holder, rank: index + 1 }))
    );
  }
  const summary = await persistAutomaticAllocation(states, allocations, dateKey, now);
  return { dateKey, summary };
}

export { selectTopHolders };