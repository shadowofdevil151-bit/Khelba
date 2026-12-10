export const BADGE_SLUGS = Object.freeze({
  ARCHITECT: "Architect",
  KING: "King",
  BUTCHER: "Butcher",
  TITAN: "Titan",
  DEADEYE: "DeadEye",
});

export const BADGE_CODE_BY_SLUG = Object.freeze({
  [BADGE_SLUGS.ARCHITECT]: "ARCHITECT",
  [BADGE_SLUGS.KING]: "KING",
  [BADGE_SLUGS.BUTCHER]: "KILLER",
  [BADGE_SLUGS.DEADEYE]: "DEADEYE",
  [BADGE_SLUGS.TITAN]: "TITAN",
});

export const BADGE_PRIORITY_ORDER = Object.freeze([
  BADGE_SLUGS.ARCHITECT,
  BADGE_SLUGS.KING,
  BADGE_SLUGS.BUTCHER,
  BADGE_SLUGS.DEADEYE,
  BADGE_SLUGS.TITAN,
]);

export const COMPETITIVE_BADGE_PRIORITY = Object.freeze([
  BADGE_SLUGS.KING,
  BADGE_SLUGS.BUTCHER,
  BADGE_SLUGS.DEADEYE,
  BADGE_SLUGS.TITAN,
]);

export const EVALUATION_METRICS = Object.freeze({
  SYSTEM: "system",
  SCORE: "score",
  WIN: "win",
  STREAK: "streak",
  ACCURACY: "accuracy",
});

export const BADGE_HISTORY_EVENTS = Object.freeze({
  AWARDED: "AWARDED",
  DETHRONED: "DETHRONED",
  VACATED: "VACATED",
  MANUAL_SET: "MANUAL_SET",
  MANUAL_REMOVED: "MANUAL_REMOVED",
});

export const BADGE_TIMEZONE = "Asia/Dhaka";
export const BATTLE_RETENTION_LIMIT = 100;
export const BUTCHER_WINDOW_DAYS = 7;
export const DEADEYE_MIN_BATTLES = 50;
export const PREVIOUS_HOLDERS_LIMIT = 20;
export const ARCHITECT_MAX_HOLDERS = 5;

export const DEFAULT_BADGE_DEFINITIONS = Object.freeze([
  {
    badgeSlug: BADGE_SLUGS.ARCHITECT,
    maxHolders: ARCHITECT_MAX_HOLDERS,
    evaluationMetric: EVALUATION_METRICS.SYSTEM,
    evaluationProcess:
      "Manually set and managed by the creator/system. Does not auto-change during daily cron evaluation.",
  },
  {
    badgeSlug: BADGE_SLUGS.KING,
    maxHolders: 1,
    evaluationMetric: EVALUATION_METRICS.SCORE,
    evaluationProcess:
      "Highest all-time lifetime battle_points across active users.",
  },
  {
    badgeSlug: BADGE_SLUGS.BUTCHER,
    maxHolders: 1,
    evaluationMetric: EVALUATION_METRICS.WIN,
    evaluationProcess:
      "Most unique opponents defeated within the rolling last 7 days (Asia/Dhaka).",
  },
  {
    badgeSlug: BADGE_SLUGS.TITAN,
    maxHolders: 1,
    evaluationMetric: EVALUATION_METRICS.STREAK,
    evaluationProcess:
      "Highest active currentStreak from BattleReport.",
  },
  {
    badgeSlug: BADGE_SLUGS.DEADEYE,
    maxHolders: 1,
    evaluationMetric: EVALUATION_METRICS.ACCURACY,
    evaluationProcess:
      "Highest battle accuracy across the latest 50 battles; eligible only if the player has played at least 50 battles.",
  },
]);

/**
 * Returns "YYYY-MM-DD" in Asia/Dhaka for a given Date (defaults to now).
 */
export function getDhakaDateKey(date = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: BADGE_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
}

/**
 * Returns a Date representing 00:00:00 Asia/Dhaka for `daysAgo` days before `date`
 * (0 = start of today in Asia/Dhaka, 6 = start of 6 days ago so [start, now] covers 7 Dhaka days).
 */
export function getDhakaDayStartUtc(daysAgo = 0, date = new Date()) {
  const baseKey = getDhakaDateKey(date);
  const [year, month, day] = baseKey.split("-").map(Number);
  // Asia/Dhaka is UTC+6 (no DST). Midnight Dhaka = previous day 18:00:00 UTC.
  const utcMidnightOfDhakaDay = Date.UTC(year, month - 1, day, -6, 0, 0, 0);
  return new Date(utcMidnightOfDhakaDay - daysAgo * 24 * 60 * 60 * 1000);
}