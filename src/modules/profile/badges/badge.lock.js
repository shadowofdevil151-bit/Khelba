import { randomUUID } from "node:crypto";
import { redis } from "../../../config/redis.js";
import { AppLogger } from "../../../utils/logger.js";

const LOCK_KEY = "badges:allocation:lock";
const LOCK_TTL_MS = 15 * 60 * 1000;

const RELEASE_LOCK_SCRIPT = `
if redis.call("GET", KEYS[1]) == ARGV[1] then
  return redis.call("DEL", KEYS[1])
end
return 0
`;

export async function withBadgeAllocationLock(work) {
  const token = randomUUID();
  const acquired = await redis.set(LOCK_KEY, token, "PX", LOCK_TTL_MS, "NX");
  if (acquired !== "OK") return { acquired: false, result: null };

  try {
    return { acquired: true, result: await work() };
  } finally {
    try {
      const released = await redis.eval(RELEASE_LOCK_SCRIPT, 1, LOCK_KEY, token);
      if (!released) {
        AppLogger.warn("[Badges] Allocation lock expired before release.", {
          component: "badge-allocation",
        });
      }
    } catch (error) {
      AppLogger.error("[Badges] Failed to release allocation lock.", error, {
        component: "badge-allocation",
      });
    }
  }
}
