import mongoose from "mongoose";
import { dbConfig } from "../src/config/env.js";
import { User } from "../src/models/user.model.js";
import { BadgeState } from "../src/modules/profile/badges/badgeState.model.js";
import { BadgeHistory } from "../src/modules/profile/badges/badgeHistory.model.js";
import {
  BADGE_PRIORITY_ORDER,
  getDhakaDateKey,
} from "../src/modules/profile/badges/badge.config.js";
import { buildBadgeStateDiff } from "../src/modules/profile/badges/badge.allocation.js";

const applyChanges = process.argv.includes("--apply");
const knownPriority = new Map(BADGE_PRIORITY_ORDER.map((slug, index) => [slug, index]));

async function buildMigrationPlan() {
  const [states, usersWithLegacyStyle] = await Promise.all([
    BadgeState.find({})
      .select("badgeSlug holders previousHolders maxHolders")
      .lean(),
    User.collection.countDocuments({ activeBadgeStyle: { $exists: true } }),
  ]);
  const orderedStates = [...states].sort((a, b) => {
    const priorityA = knownPriority.get(a.badgeSlug) ?? Number.MAX_SAFE_INTEGER;
    const priorityB = knownPriority.get(b.badgeSlug) ?? Number.MAX_SAFE_INTEGER;
    return priorityA - priorityB || a.badgeSlug.localeCompare(b.badgeSlug);
  });
  const assignedUserIds = new Set();
  const nextHoldersBySlug = new Map();
  let duplicateHolderEntries = 0;

  for (const state of orderedStates) {
    const nextHolders = [];
    for (const holder of state.holders || []) {
      const userId = String(holder.userId);
      if (assignedUserIds.has(userId)) {
        duplicateHolderEntries += 1;
        continue;
      }
      assignedUserIds.add(userId);
      nextHolders.push({ ...holder, rank: nextHolders.length + 1 });
    }
    nextHoldersBySlug.set(state.badgeSlug, nextHolders);
  }

  const now = new Date();
  const dateKey = getDhakaDateKey(now);
  const updates = [];
  const histories = [];
  const removalsByBadge = {};

  for (const state of states) {
    const diff = buildBadgeStateDiff(
      state,
      nextHoldersBySlug.get(state.badgeSlug) || [],
      dateKey,
      now
    );
    if (!diff.lineupChanged) continue;

    removalsByBadge[state.badgeSlug] = diff.history?.fromUserIds?.length || 0;
    updates.push({
      updateOne: {
        filter: { _id: state._id },
        update: {
          $set: {
            holders: diff.holders,
            previousHolders: diff.previousHolders,
          },
        },
      },
    });
    if (diff.history) histories.push(diff.history);
  }

  return {
    dateKey,
    usersWithLegacyStyle,
    duplicateHolderEntries,
    removalsByBadge,
    updates,
    histories,
  };
}

async function run() {
  if (!dbConfig.mongo.mainUri) {
    throw new Error("MONGODB_MAIN_URI (or MONGODB_URI) must be configured.");
  }
  await mongoose.connect(dbConfig.mongo.mainUri);
  const plan = await buildMigrationPlan();
  const summary = {
    mode: applyChanges ? "apply" : "dry-run",
    usersWithLegacyStyle: plan.usersWithLegacyStyle,
    duplicateHolderEntries: plan.duplicateHolderEntries,
    holdersRemovedByBadge: plan.removalsByBadge,
    statesToUpdate: plan.updates.length,
    historyEventsToInsert: plan.histories.length,
  };

  if (!applyChanges) {
    console.info("Dry run only. No documents were changed. Re-run with --apply to execute this migration.");
    console.info(JSON.stringify(summary, null, 2));
    return;
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      if (plan.updates.length) {
        await BadgeState.bulkWrite(plan.updates, { session, ordered: true });
      }
      if (plan.histories.length) {
        await BadgeHistory.insertMany(plan.histories, { session, ordered: true });
      }
      if (plan.usersWithLegacyStyle) {
        await User.collection.updateMany(
          { activeBadgeStyle: { $exists: true } },
          { $unset: { activeBadgeStyle: "" } },
          { session }
        );
      }
    });
  } finally {
    await session.endSession();
  }

  console.info("Badge migration completed.");
  console.info(JSON.stringify(summary, null, 2));
}

run()
  .catch((error) => {
    console.error("Badge migration failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
