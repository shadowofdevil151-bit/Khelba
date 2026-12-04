import mongoose from "mongoose";
import { BattleHistory } from "../../models/battleHistory.model.js";

const BATTLE_RETENTION_LIMIT = 100;

/**
 * Ensures `userId` retains at most `maxKeep` (default 100) most recent BattleHistory records.
 * Deletes any older history records for that user.
 * Note: Because a battle has 2 players, only delete a document if BOTH players have > maxKeep
 * records OR if you store per-user history; if BattleHistory is shared between two players,
 * we check whether the other player still needs that battle within their latest `maxKeep`.
 */
export async function pruneOldBattlesForUser(
  userId,
  maxKeep = BATTLE_RETENTION_LIMIT
) {
  if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
    return { deletedCount: 0 };
  }
  const uid = new mongoose.Types.ObjectId(String(userId));

  // 1. Find battles beyond the newest `maxKeep` for this user
  const overflowBattles = await BattleHistory.find({ players: uid })
    .sort({ createdAt: -1, _id: -1 })
    .skip(maxKeep)
    .select("_id players createdAt")
    .lean();

  if (overflowBattles.length === 0) {
    return { deletedCount: 0 };
  }

  // 2. 🚀 OPTIMIZATION: Find the oldest date among the overflow battles.
  // Any opponent battle older than this date is mathematically guaranteed to be 
  // outside their top `maxKeep` if they already have `maxKeep` newer battles.
  const oldestOverflowDate = overflowBattles.reduce(
    (min, battle) => (battle.createdAt < min ? battle.createdAt : min),
    overflowBattles[0].createdAt
  );

  // 3. Extract all unique opponent IDs
  const opponentIds = new Set();
  for (const battle of overflowBattles) {
    for (const playerId of battle.players || []) {
      if (String(playerId) !== String(uid)) {
        opponentIds.add(String(playerId));
      }
    }
  }

  if (opponentIds.size === 0) {
    // No opponents (e.g., all were bots). All overflow battles can be deleted.
    const deletableIds = overflowBattles.map((b) => b._id);
    const res = await BattleHistory.deleteMany({ _id: { $in: deletableIds } });
    return { deletedCount: res.deletedCount || 0 };
  }

  // 4. 🚀 OPTIMIZATION: Fetch all relevant opponent battles in a SINGLE query.
  // We only need battles newer than the oldest overflow battle.
  // This perfectly utilizes the { players: 1, createdAt: -1 } compound index.
  const opponentObjectIds = Array.from(opponentIds).map(id => new mongoose.Types.ObjectId(id));
  const opponentRecentBattles = await BattleHistory.find({
    players: { $in: opponentObjectIds },
    createdAt: { $gte: oldestOverflowDate }
  })
    .select("_id players createdAt")
    .lean();

  // 5. Group by opponent in Node.js RAM (Extremely lightweight, max ~5000 docs)
  const battlesByOpponent = new Map();
  for (const battle of opponentRecentBattles) {
    for (const playerId of battle.players) {
      const pidStr = String(playerId);
      if (opponentIds.has(pidStr)) {
        if (!battlesByOpponent.has(pidStr)) {
          battlesByOpponent.set(pidStr, []);
        }
        battlesByOpponent.get(pidStr).push(battle);
      }
    }
  }

  // 6. Find the protected battles (top `maxKeep`) for each opponent
  const protectedBattleIds = new Set();
  for (const [oppId, battles] of battlesByOpponent.entries()) {
    // Sort descending by createdAt, then _id
    battles.sort((a, b) => {
      if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt;
      return String(b._id).localeCompare(String(a._id));
    });
    // Take the top `maxKeep`
    const topBattles = battles.slice(0, maxKeep);
    for (const battle of topBattles) {
      protectedBattleIds.add(String(battle._id));
    }
  }

  // 7. Determine which overflow battles are NOT protected by any opponent
  const deletableIds = overflowBattles
    .map((b) => b._id)
    .filter((id) => !protectedBattleIds.has(String(id)));

  if (deletableIds.length === 0) {
    return { deletedCount: 0 };
  }

  // 8. Delete the unprotected overflow battles in a single operation
  const res = await BattleHistory.deleteMany({ _id: { $in: deletableIds } });
  return { deletedCount: res.deletedCount || 0 };
}

/**
 * Convenience helper to prune for all players right after a battle is finalized.
 */
export async function pruneOldBattlesForPlayers(
  playerIds = [],
  maxKeep = BATTLE_RETENTION_LIMIT
) {
  let totalDeleted = 0;
  for (const pid of playerIds) {
    const { deletedCount } = await pruneOldBattlesForUser(pid, maxKeep);
    totalDeleted += deletedCount;
  }
  return { deletedCount: totalDeleted };
}