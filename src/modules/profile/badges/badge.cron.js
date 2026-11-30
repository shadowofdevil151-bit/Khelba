import cron from "node-cron";
import { AppLogger } from "../../../utils/logger.js";
import { BadgeState } from "./badgeState.model.js";
import {
  BADGE_SLUGS,
  BADGE_TIMEZONE,
  getDhakaDateKey,
} from "./badge.config.js";
import {
  ensureDefaultBadgeStates,
  evaluateAllAutomaticBadges,
} from "./badge.evaluator.js";
import { syncBadgesToRedis } from "./badge.redis.js";

let scheduledTask = null;
let isEvaluating = false;

export async function runDailyBadgeEvaluation({ force = false } = {}) {
  if (isEvaluating) {
    AppLogger.warn("[Badges] Evaluation already in progress, skipping duplicate trigger.");
    return { skipped: true, reason: "already_running" };
  }

  isEvaluating = true;
  try {
    const now = new Date();
    const todayKey = getDhakaDateKey(now);

    if (!force) {
      const autoStates = await BadgeState.find({
        badgeSlug: { $ne: BADGE_SLUGS.ARCHITECT },
      })
        .select("lastEvaluatedDateKey")
        .lean();

      const allAlreadyEvaluatedToday =
        autoStates.length > 0 &&
        autoStates.every((s) => s.lastEvaluatedDateKey === todayKey);

      if (allAlreadyEvaluatedToday) {
        await syncBadgesToRedis();
        return {
          skipped: true,
          reason: "already_evaluated_today",
          dateKey: todayKey,
        };
      }
    }

    const result = await evaluateAllAutomaticBadges(now);
    const redisSummary = await syncBadgesToRedis();

    AppLogger.info("[Badges] Daily evaluation complete", {
      dateKey: result.dateKey,
      badgedUsersCount: redisSummary.badgedUsersCount,
      summary: result.summary,
    });

    return {
      skipped: false,
      ...result,
      redisSummary,
    };
  } finally {
    isEvaluating = false;
  }
}

export async function initBadgeScheduler({ cronExpression = "5 0 * * *" } = {}) {
  await ensureDefaultBadgeStates();
  await syncBadgesToRedis();

  const autoStates = await BadgeState.find({
    badgeSlug: { $ne: BADGE_SLUGS.ARCHITECT },
  })
    .select("badgeSlug holders lastEvaluatedDateKey")
    .lean();

  const hasAnyThronedPlayer = autoStates.some(
    (s) => Array.isArray(s.holders) && s.holders.length > 0
  );
  const hasAnyPriorEvaluation = autoStates.some((s) =>
    Boolean(s.lastEvaluatedDateKey)
  );

  if (!hasAnyThronedPlayer && !hasAnyPriorEvaluation) {
    AppLogger.info("[Badges] No throned holders found on boot. Running initial evaluation...");
    await runDailyBadgeEvaluation({ force: true });
  } else {
    AppLogger.info("[Badges] Existing throned holders/state found. Skipping startup evaluation.");
  }

  if (scheduledTask) {
    scheduledTask.stop();
  }

  scheduledTask = cron.schedule(
    cronExpression,
    async () => {
      try {
        await runDailyBadgeEvaluation({ force: false });
      } catch (err) {
        AppLogger.error("[Badges] Scheduled daily evaluation failed", err);
      }
    },
    {
      timezone: BADGE_TIMEZONE,
    }
  );

  AppLogger.info(`[Badges] Daily cron scheduled (${cronExpression} ${BADGE_TIMEZONE}).`);
  return scheduledTask;
}