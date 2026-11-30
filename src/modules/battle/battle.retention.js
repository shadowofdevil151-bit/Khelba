import mongoose from "mongoose";
import { BattleHistory } from "../../models/battleHistory.model.js";

/**
 * Ensures `userId` retains at most `maxKeep` (default 100) most recent BattleHistory records.
 * Deletes any older history records for that user.
 * Note: Because a battle has 2 players, only delete a document if BOTH players have > maxKeep
 * records OR if you store per-user history; if BattleHistory is shared between two players,
 * we check whether the other player still needs that battle within their latest `maxKeep`.
 */

const BATTLE_RETENTION_LIMIT = 100;

export async function pruneOldBattlesForUser(
  userId,
  maxKeep = BATTLE_RETENTION_LIMIT
) {
  if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
    return { deletedCount: 0 };
  }

  const uid = new mongoose.Types.ObjectId(String(userId));

  // Find battles beyond the newest `maxKeep` for this user
  const overflowBattles = await BattleHistory.find({ players: uid })
    .sort({ createdAt: -1, _id: -1 })
    .skip(maxKeep)
    .select("_id players")
    .lean();

  if (overflowBattles.length === 0) {
    return { deletedCount: 0 };
  }

  // Since BattleHistory is shared by 2 players, keep a battle if the opponent still has it
  // in their top `maxKeep` newest battles; delete only when no participant needs it anymore.
  const opponentIds = new Set();
  for (const b of overflowBattles) {
    for (const p of b.players || []) {
      if (String(p) !== String(uid)) {
        opponentIds.add(String(p));
      }
    }
  }

  const protectedBattleIds = new Set();
  for (const oppIdStr of opponentIds) {
    const oppTopIds = await BattleHistory.find({
      players: new mongoose.Types.ObjectId(oppIdStr),
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(maxKeep)
      .select("_id")
      .lean();

    for (const doc of oppTopIds) {
      protectedBattleIds.add(String(doc._id));
    }
  }

  const deletableIds = overflowBattles
    .map((b) => b._id)
    .filter((id) => !protectedBattleIds.has(String(id)));

  if (deletableIds.length === 0) {
    return { deletedCount: 0 };
  }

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