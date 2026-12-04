This file is a merged representation of a subset of the codebase, containing specifically included files, combined into a single document by Repomix.
The content has been processed where empty lines have been removed.

# File Summary

## Purpose
This file contains a packed representation of a subset of the repository's contents that is considered the most important context.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Only files matching these patterns are included: package.json, app.js, server.js, shutdownState.js, src/**, redis/seed-battle-bots.sh, scripts/migrate-chat-indexes.js, Dockerfile, docker-compose.yml, docker/development-entrypoint.cjs
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Empty lines have been removed from all files
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
docker/
  development-entrypoint.cjs
redis/
  seed-battle-bots.sh
scripts/
  migrate-chat-indexes.js
src/
  config/
    cloudinary.js
    context.js
    db.js
    env.js
    logger.js
    metrics.js
    passport.js
    queue.js
    ratelimiter.js
    redis.js
  constants/
    cache.constants.js
    jobs.constants.js
    user.constants.js
  middlewares/
    admin.middleware.js
    asyncHandler.middleware.js
    auth.middleware.js
    context.middleware.js
    error.middleware.js
    upload.middleware.js
    validate.middleware.js
  models/
    academicSubjectReport.model.js
    auditLog.model.js
    battleHistory.model.js
    battleReport.model.js
    chat.model.js
    cq.model.js
    mcq.model.js
    notification.model.js
    session.model.js
    user.model.js
  modules/
    academic/
      academic.constants.js
      academic.controller.js
      academic.routes.js
      academic.service.js
      academic.validator.js
    admin/
      admin.announcement.js
      admin.battle.service.js
      admin.content.service.js
      admin.controller.js
      admin.health.service.js
      admin.routes.js
      admin.service.js
      admin.support.service.js
      admin.validator.js
    auth/
      auth.controller.js
      auth.mobile.controller.js
      auth.routes.js
      auth.service.js
      auth.validator.js
      authenticateAccessToken.js
      passwordReset.utils.js
    battle/
      battle.analytics.mapper.js
      battle.analytics.service.js
      battle.answers.js
      battle.bot-chat.dialogues.js
      battle.bot.js
      battle.constants.js
      battle.controller.js
      battle.jobs.js
      battle.matchmaking-cancel.js
      battle.questions.js
      battle.redis.js
      battle.retention.js
      battle.rounds.js
      battle.routes.js
      battle.scoring.js
      battle.service.js
      battle.socket.js
      battle.state.js
      battle.validator.js
    battle-friend/
      battle-friend.controller.js
      battle-friend.routes.js
      battle-friend.service.js
    chat/
      chat.constants.js
      chat.controller.js
      chat.routes.js
      chat.service.js
    leaderboard/
      leaderboard.controller.js
      leaderboard.routes.js
      leaderboard.service.js
    notification/
      notification.controller.js
      notification.routes.js
      notification.service.js
    profile/
      badges/
        badge.allocation.js
        badge.config.js
        badge.controller.js
        badge.cron.js
        badge.evaluator.js
        badge.lock.js
        badge.redis.js
        badge.routes.js
        badge.service.js
        badgeHistory.model.js
        badgeState.model.js
    user/
      friendship.utils.js
      user.controller.js
      user.routes.js
      user.service.js
  queues/
    main.queue.js
  routes/
    index.js
  services/
    cache.service.js
    streak.service.js
  socket/
    index.js
  utils/
    ApiError.js
    ApiResponse.js
    calculateBattlePoints.js
    cookieOptions.js
    createRedisCommand.js
    enrichBadges.js
    isValidRefreshToken.js
    logger.js
    mobileGoogleAuth.js
    queuePayload.js
    streak.js
    transaction.js
    waitForRedisReady.js
  workers/
    handlers/
      battle/
        bot-chat.handler.js
        bot-report.js
        matchmaking.handler.js
        round.handler.js
        socketEmitter.js
        terminal.handler.js
      email.handler.js
    jobRegistry.js
    start.js
    worker.js
  observability.js
  telemetry-preload.js
app.js
docker-compose.yml
Dockerfile
package.json
server.js
shutdownState.js
```

# Files

## File: src/modules/battle/battle.analytics.mapper.js
```javascript
const toId = (value) => value?.toString?.() || String(value || "");
const getMapValue = (value, key) => (
    value instanceof Map ? value.get(key) : value?.[key]
);
export const mapBattleAnalyticsHistory = (history, userId, opponents) => {
    const userKey = toId(userId);
    const opponentById = new Map(opponents.map((opponent) => [toId(opponent._id), opponent]));
    return history.map((match) => {
        const opponentId = (match.players || []).map(toId).find((id) => id !== userKey) || "";
        const opponent = opponentById.get(opponentId);
        const isBotOpponent = Boolean(match.isBot && toId(match.botuserid) === opponentId);
        const winnerId = toId(match.winner);
        const ownResult = match.player_results?.[userKey] || {};
        return {
            battleId: match.battleId,
            subjectCode: match.subject_code,
            chapter: match.chapter,
            outcome: winnerId === "DRAW"
                ? "draw"
                : winnerId === userKey ? "win" : "loss",
            ownScore: Number(getMapValue(match.scores, userKey)) || 0,
            opponentScore: Number(getMapValue(match.scores, opponentId)) || 0,
            correctAnswers: Number(ownResult.correctAnswers) || 0,
            answeredQuestions: Number(ownResult.answeredQuestions) || 0,
            accuracy: Number(ownResult.accuracy) || 0,
            isForfeit: Boolean(match.isForfeit),
            opponent: {
                userId: opponentId,
                username: isBotOpponent ? "Khelba Bot" : opponent?.username || "অজানা প্রতিপক্ষ",
                avatarUrl: opponent?.avatar?.url || null,
                badge: isBotOpponent
                    ? { hasBadge: false, code: null }
                    : opponent?.badge || { hasBadge: false, code: null },
                isBot: isBotOpponent
            },
            playedAt: match.finalizedAt || match.createdAt
        };
    });
};
```

## File: src/modules/battle/battle.analytics.service.js
```javascript
import { BattleHistory } from "../../models/battleHistory.model.js";
import { User } from "../../models/user.model.js";
import { LeaderboardService } from "../leaderboard/leaderboard.service.js";
import { attachBadgesToUsers } from "../../utils/enrichBadges.js";
import { mapBattleAnalyticsHistory } from "./battle.analytics.mapper.js";
const HISTORY_LIMIT = 10;
const toId = (value) => value?.toString?.() || String(value || "");
export const BattleAnalyticsService = {
    async getForUser(userId) {
        const userKey = toId(userId);
        const [leaderboard, history] = await Promise.all([
            LeaderboardService.me(userKey, { includeBadge: false }),
            BattleHistory.find({ players: userId })
                .select("battleId subject_code chapter players scores winner player_results botuserid isBot isForfeit finalizedAt createdAt")
                .sort({ createdAt: -1 })
                .limit(HISTORY_LIMIT)
                .lean()
        ]);
        const opponentIds = [...new Set(history
            .flatMap((match) => match.players || [])
            .map(toId)
            .filter((id) => id && id !== userKey))];
        const opponents = opponentIds.length
            ? await User.find({ _id: { $in: opponentIds }, status: "ACTIVE" })
                .select("_id username avatar")
                .lean()
            : [];
        const opponentsWithBadges = await attachBadgesToUsers(opponents);
        return {
            summary: {
                position: leaderboard.position,
                totalPlayers: leaderboard.totalPlayers,
                battleScore: leaderboard.battleScore,
                currentStreak: leaderboard.currentStreak || 0,
                battleStats: leaderboard.battleStats
            },
            history: mapBattleAnalyticsHistory(history, userKey, opponentsWithBadges)
        };
    }
};
```

## File: src/modules/profile/badges/badge.allocation.js
```javascript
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
```

## File: src/modules/profile/badges/badge.lock.js
```javascript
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
```

## File: docker/development-entrypoint.cjs
```javascript
const { createHash } = require("node:crypto");
const { execFileSync, spawn } = require("node:child_process");
const { readFileSync, writeFileSync } = require("node:fs");
const lockHash = createHash("sha256")
    .update(readFileSync("package-lock.json"))
    .digest("hex");
const markerPath = "node_modules/.package-lock.sha256";
let installedHash = "";
try {
    installedHash = readFileSync(markerPath, "utf8").trim();
} catch (error) {
    if (error.code !== "ENOENT") throw error;
}
if (installedHash !== lockHash) {
    execFileSync("npm", ["ci", "--omit=dev"], { stdio: "inherit" });
    writeFileSync(markerPath, lockHash);
}
const [command, ...args] = process.argv.slice(2);
if (!command) throw new Error("A development container command is required.");
const child = spawn(command, args, { stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => child.kill(signal));
}
child.on("error", (error) => {
    console.error("Failed to start development container command:", error);
    process.exitCode = 1;
});
child.on("exit", (code, signal) => {
    process.exitCode = code ?? (signal ? 1 : 0);
});
```

## File: redis/seed-battle-bots.sh
```bash
#!/bin/sh
set -eu
set -f
redis-server --appendonly yes &
redis_pid=$!
shutdown() {
    kill -TERM "$redis_pid" 2>/dev/null || true
    wait "$redis_pid"
}
trap shutdown INT TERM
until redis-cli -h 127.0.0.1 ping >/dev/null 2>&1; do
    if ! kill -0 "$redis_pid" 2>/dev/null; then
        wait "$redis_pid"
        exit 1
    fi
    sleep 1
done
# Hardcoded array of your bot IDs
BOT_IDS="6ad32b0d4e2fd73eeecfc777"
for bot_id in $BOT_IDS; do
    # Validation checks remain intact
    if [ "${#bot_id}" -ne 24 ]; then
        echo "Invalid bot ObjectId: $bot_id" >&2
        exit 1
    fi
    redis-cli -h 127.0.0.1 SADD battle:bots:available "$bot_id" >/dev/null
done
wait "$redis_pid"
```

## File: scripts/migrate-chat-indexes.js
```javascript
import mongoose from "mongoose";
import { dbConfig } from "../src/config/env.js";
import { Chat } from "../src/models/chat.model.js";
import { Message } from "../src/models/chat.model.js";
const messageCollection = Message.collection;
const messageIndexes = await messageCollection.indexes();
const hasChatHistoryIndex = messageIndexes.some(
    (index) =>
        index.key &&
        index.key.chatKey === 1 &&
        index.key.createdAt === -1
);
if (!hasChatHistoryIndex) {
    console.info("Creating compound index on Message collection...");
    await messageCollection.createIndex(
        { chatKey: 1, createdAt: -1 },
        { name: "chatKey_1_createdAt_-1" }
    );
    console.info("Message compound index created successfully.");
} else {
    console.info("Message compound index already exists.");
}
const isSingleFieldIndex = (index, field) => {
    const entries = Object.entries(index.key || {});
    return entries.length === 1 && entries[0][0] === field && entries[0][1] === 1;
};
const run = async () => {
    Chat.schema.set("autoIndex", false);
    await mongoose.connect(dbConfig.mongo.uri);
    const collection = Chat.collection;
    const duplicateChatKeys = await collection.aggregate([
        { $match: { chatKey: { $type: "string" } } },
        { $group: { _id: "$chatKey", count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
        { $limit: 5 }
    ]).toArray();
    if (duplicateChatKeys.length) {
        throw new Error(
            `Cannot create unique chatKey index; duplicate keys exist: ${duplicateChatKeys.map(({ _id }) => _id).join(", ")}`
        );
    }
    let indexes = await collection.indexes();
    const chatKeyIndex = indexes.find((index) => isSingleFieldIndex(index, "chatKey"));
    if (chatKeyIndex && (chatKeyIndex.unique !== true || chatKeyIndex.sparse !== true)) {
        await collection.dropIndex(chatKeyIndex.name);
    }
    if (!chatKeyIndex || chatKeyIndex.unique !== true || chatKeyIndex.sparse !== true) {
        await collection.createIndex({ chatKey: 1 }, { unique: true, sparse: true, name: "chatKey_1" });
    }
    indexes = await collection.indexes();
    for (const index of indexes.filter((candidate) =>
        isSingleFieldIndex(candidate, "participants") && candidate.unique === true
    )) {
        await collection.dropIndex(index.name);
    }
    indexes = await collection.indexes();
    if (!indexes.some((index) => isSingleFieldIndex(index, "participants") && index.unique !== true)) {
        await collection.createIndex({ participants: 1 }, { name: "participants_1" });
    }
    console.info("Chat indexes migrated. Chat documents were not modified.");
    // console.log(dbConfig.mongo.chats.getIndexes())
};
run()
    .catch((error) => {
        console.error("Chat index migration failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
```

## File: src/config/cloudinary.js
```javascript
import { v2 as cloudinary } from 'cloudinary';
import { storageConfig } from './env.js';
cloudinary.config({
    cloud_name: storageConfig.cloudinary.cloudName,
    api_key: storageConfig.cloudinary.apiKey,
    api_secret: storageConfig.cloudinary.apiSecret,
});
export default cloudinary;
```

## File: src/config/context.js
```javascript
import { AsyncLocalStorage } from "async_hooks";
import { logger as rootLogger } from "./logger.js";
import { serverConfig } from "./env.js";
export const asyncLogStore = new AsyncLocalStorage();
const fallbackContextId = `system_${serverConfig.processType}`;
export const getContextLogger = () => {
    return asyncLogStore.getStore()?.logger || rootLogger;
};
export const getContextReqId = () => {
    return asyncLogStore.getStore()?.reqId || fallbackContextId;
};
```

## File: src/config/logger.js
```javascript
import pino from "pino";
import { serverConfig } from "./env.js";
export const logger = pino({
    level: serverConfig.logLevel,
    timestamp: pino.stdTimeFunctions.isoTime,
    redact: {
        paths: [
            "req.headers.authorization",
            "req.headers.cookie",
            "password",
            "*.password",
            "token",
            "*.token",
            "accessToken",
            "*.accessToken",
            "refreshToken",
            "*.refreshToken",
            "verificationUrl",
            "*.verificationUrl",
            "resetUrl",
            "*.resetUrl",
            "encryptedPayload",
            "*.encryptedPayload",
            "clientSecret",
            "email_pass"
        ],
        censor: "[REDACTED]"
    }
});
```

## File: src/config/passport.js
```javascript
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import crypto from "crypto";
import { User } from "../models/user.model.js";
import { oauthConfig } from "./env.js";
import { GET_USER_PROVIDER, GET_USER_ROLES } from "../constants/user.constants.js";
import cloudinary from "./cloudinary.js";
import { AppLogger } from "../utils/logger.js";
const uploadGoogleAvatar = async (photoUrl) => {
    if (!photoUrl) return null;
    let parsedUrl;
    try {
        parsedUrl = new URL(photoUrl);
    } catch {
        return null;
    }
    if (parsedUrl.protocol !== "https:" ||
        !(parsedUrl.hostname === "googleusercontent.com" || parsedUrl.hostname.endsWith(".googleusercontent.com"))) {
        AppLogger.warn("Google OAuth returned a profile image URL outside the allowed host.");
        return null;
    }
    const result = await cloudinary.uploader.upload(parsedUrl.toString(), {
        folder: "user_profiles",
        resource_type: "image"
    });
    if (!result?.public_id || !result?.secure_url || !result?.format) {
        throw new Error("Cloudinary returned incomplete Google avatar metadata.");
    }
    return {
        publicId: result.public_id,
        url: result.secure_url.replace("/upload/", "/upload/f_auto,q_auto/"),
        mimeType: result.format.toLowerCase() === "jpg" ? "image/jpeg" : `image/${result.format.toLowerCase()}`
    };
};
passport.use(
    new GoogleStrategy(
        {
            clientID: oauthConfig.google.clientId,
            clientSecret: oauthConfig.google.clientSecret,
            callbackURL: oauthConfig.google.callbackUrl,
            proxy: true,
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                if (!profile?.emails?.[0]?.value) {
                    return done(new Error("OAuth validation failed: No valid email address provided by Google account authority node."), null);
                }
                if (profile.emails[0].verified !== true) {
                    return done(new Error("OAuth validation failed: Google email address is not verified."), null);
                }
                const googleEmail = profile.emails[0].value.toLowerCase().trim();
                const googleUsername = profile.displayName || "User";
                const oauthProvider = GET_USER_PROVIDER.GOOGLE;
                const oauthId = profile.id;
                let user = await User.findOne({ oauthId, provider: GET_USER_PROVIDER.GOOGLE });
                if (!user) {
                    user = await User.findOne({ email: googleEmail });
                }
                if (user) {
                    if (user.provider === GET_USER_PROVIDER.LOCAL && !user.oauthId) {
                        user.provider = oauthProvider;
                        user.oauthId = oauthId;
                        if (!user.isEmailVerified) {
                            user.isEmailVerified = true;
                        }
                        await user.save();
                    }
                } else {
                    const uniqueSuffix = crypto.randomBytes(3).toString("hex");
                    const cleanUsername = googleUsername.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
                    const finalizedUsername = `${cleanUsername}${uniqueSuffix}`;
                    const avatar = await uploadGoogleAvatar(profile.photos?.[0]?.value);
                    user = await User.create({
                        username: finalizedUsername,
                        email: googleEmail,
                        provider: oauthProvider,
                        oauthId: oauthId,
                        role: GET_USER_ROLES.MEMBER,
                        isEmailVerified: true,
                        avatar: avatar || { publicId: null, url: null, mimeType: null }
                    });
                }
                const currentAvatarUrl = user.avatar?.url;
                const storedGoogleAvatar = currentAvatarUrl && (() => {
                    try {
                        const url = new URL(currentAvatarUrl);
                        return url.protocol === "https:" &&
                            (url.hostname === "googleusercontent.com" || url.hostname.endsWith(".googleusercontent.com"));
                    } catch {
                        return false;
                    }
                })();
                if (storedGoogleAvatar && profile.photos?.[0]?.value) {
                    try {
                        const avatar = await uploadGoogleAvatar(profile.photos[0].value);
                        if (avatar) {
                            user.avatar = avatar;
                            await user.save();
                        }
                    } catch (error) {
                        AppLogger.warn("Could not migrate an existing Google avatar to Cloudinary.", {
                            userId: user._id.toString(),
                            error
                        });
                    }
                }
                return done(null, user);
            } catch (error) {
                return done(error, null);
            }
        }
    )
);
export default passport;
```

## File: src/config/queue.js
```javascript
import { dbConfig } from "./env.js";
const redisUrl = new URL(dbConfig.redis.url);
if (!["redis:", "rediss:"].includes(redisUrl.protocol)) {
    throw new Error("REDIS_URL must use the redis:// or rediss:// protocol.");
}
const database = redisUrl.pathname.length > 1 ? Number(redisUrl.pathname.slice(1)) : undefined;
if (database !== undefined && (!Number.isSafeInteger(database) || database < 0)) {
    throw new Error("REDIS_URL database path must be a non-negative integer.");
}
const port = Number(redisUrl.port || 6379);
if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
    throw new Error("REDIS_URL port must be between 1 and 65535.");
}
export const QUEUE_NAME = "core-tasks";
export const redisConnectionOptions = {
    host: redisUrl.hostname,
    port,
    username: redisUrl.username ? decodeURIComponent(redisUrl.username) : undefined,
    password: redisUrl.password ? decodeURIComponent(redisUrl.password) : undefined,
    db: database,
    ...(redisUrl.protocol === "rediss:" ? { tls: { servername: redisUrl.hostname } } : {}),
    maxRetriesPerRequest: null,
};
```

## File: src/config/ratelimiter.js
```javascript
import { rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { redis } from "./redis.js";
import { createRedisCommand } from "../utils/createRedisCommand.js";
export const globalLimiter = rateLimit({
    store: new RedisStore({
        sendCommand: createRedisCommand(redis),
    }),
    windowMs: 15 * 60 * 1000, 
    limit: 50000,
    delayMs: 0,
    maxDelayMs: 0,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        success: false,
        status: 429,
        message: "Too many requests originating from this IP address. Please try again later."
    },
});
```

## File: src/config/redis.js
```javascript
import Redis from "ioredis";
import { AppLogger } from "../utils/logger.js";
import { dbConfig } from "./env.js";
const redisUrl = dbConfig.redis.url;
export const redis = new Redis(redisUrl, {
  retryStrategy: (times) => Math.min(times * 50, 2000),
  connectTimeout: 5000,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
});
redis.on("ready", () => {
  AppLogger.info("Redis node connection handshake completed", { component: "redis" });
});
redis.on("error", (error) => {
  AppLogger.error("Connectivity fault encountered on Redis driver", error, { component: "redis" });
});
redis.on("close", () => {
  AppLogger.warn("Redis memory storage connection socket link closed", { component: "redis" });
});
export const closeRedis = async () => {
  AppLogger.info("Initiating graceful disconnection sequence on redis engine", { component: "redis" });
  await redis.quit();
};
```

## File: src/constants/cache.constants.js
```javascript
// src/constants/cache.constants.js
import crypto from "crypto";
import { securityConfig } from "../config/env.js";
export const CACHE_KEYS = {
    BLACKLIST_TOKEN: (token) =>
        `blacklist:${crypto.createHash("sha256").update(token).digest("hex")}`,
    PASSWORD_RESET_TOKEN: (hashedToken) =>
        `auth:reset-token:${hashedToken}`,
    PASSWORD_RESET_RATE_LIMIT: (userId) =>
        `auth:password-reset-limit:${userId}`,
    EMAIL_VERIFICATION_RATE_LIMIT: (email) =>
        `auth:email-verification-limit:${email}`,
    EMAIL_VERIFICATION_TOKEN: (hashedToken) =>
        `auth:email-verification:${hashedToken}`,
    // 🚀 OPTIMIZATION: Short-lived cache for authenticated user payloads
    AUTH_USER: (userId) => `auth:user:${userId}`,
};
export const CACHE_TTL = {
    BLACKLIST_TOKEN: securityConfig.tokens.accessTokenExpiry,
    PASSWORD_RESET_TOKEN: 60 * 15,
    PASSWORD_RESET_RATE_LIMIT: 60,
    EMAIL_VERIFICATION_RATE_LIMIT: 60,
    EMAIL_VERIFICATION_TOKEN: 60 * 15,
    // 🚀 OPTIMIZATION: 60 seconds is the sweet spot for performance vs data freshness
    AUTH_USER: 60,
};
```

## File: src/constants/jobs.constants.js
```javascript
export const GET_JOB_NAME = {
    sendVerificationEmail: "SEND-VERIFICATION-EMAIL",
    sendPasswordResetEmail: "SEND-PASSWORD-RESET-EMAIL",
}
```

## File: src/constants/user.constants.js
```javascript
export const GET_USER_ROLES = Object.freeze({
    MEMBER: "MEMBER",
    ADMIN: "ADMIN"
});
export const VALID_USER_ROLES = Object.values(GET_USER_ROLES);
export const GET_USER_TIERS = Object.freeze({
    FREE: "FREE",
    PREMIUM: "PREMIUM"
});
export const VALID_USER_TIERS = Object.values(GET_USER_TIERS);
export const GET_USER_STATUS = Object.freeze({
    BANNED: "BANNED",
    ACTIVE: "ACTIVE",
    RESTRICTED: "RESTRICTED"
});
export const VALID_USER_STATUSES = Object.values(GET_USER_STATUS);
export const GET_USER_PROVIDER = Object.freeze({
    LOCAL: "LOCAL",
    GOOGLE: "GOOGLE",
    GITHUB: "GITHUB"
});
export const VALID_USER_PROVIDERS = Object.values(GET_USER_PROVIDER);
export const FRIEND_REQUEST_RESEND_COOLDOWN_MS = 24 * 60 * 60 * 1000;
```

## File: src/middlewares/admin.middleware.js
```javascript
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "./asyncHandler.middleware.js";
import { GET_USER_ROLES } from "../constants/user.constants.js";
export const verifyAdmin = asyncHandler(async (req, res, next) => {
  if (!req.user || req.user.role !== GET_USER_ROLES.ADMIN) {
    throw new ApiError(403, "Access denied. Admin privileges required.").asWarn();
  }
  next();
});
```

## File: src/middlewares/asyncHandler.middleware.js
```javascript
export const asyncHandler=(requestHandler)=>{
    return (req,res,next)=>{
        Promise.resolve(requestHandler(req,res,next))
        .catch((error) => next(error))
    }
}
```

## File: src/middlewares/auth.middleware.js
```javascript
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "./asyncHandler.middleware.js";
import { authenticateAccessToken } from "../modules/auth/authenticateAccessToken.js";
export const authenticateUser = asyncHandler(async (req, res, next) => {
    const authHeader = req.headers.authorization;
    let accessToken = null;
    if (authHeader) {
        const bearerMatch = /^Bearer\s+(\S+)$/i.exec(authHeader);
        accessToken = bearerMatch ? bearerMatch[1] : authHeader.trim();
    } else if (typeof req.cookies?.accessToken === "string") {
        accessToken = req.cookies.accessToken;
    }
    const authenticated = await authenticateAccessToken(accessToken);
    req.token = authenticated.token;
    req.user = authenticated.user;
    return next();
});
```

## File: src/middlewares/context.middleware.js
```javascript
import crypto from "crypto";
import pinoHttp from "pino-http";
import { asyncLogStore } from "../config/context.js";
import { logger as rootLogger } from "../config/logger.js";
const httpLogger = pinoHttp({
  logger: rootLogger,
  genReqId: (req) => req.headers["x-request-id"] || crypto.randomUUID(),
  customProps: (req) => ({
    http: {
      method: req.method,
      url: req.url,
      ip: req.ip || req.socket.remoteAddress
    }
  }),
  customSuccessMessage: (req, res, responseTime) => `HTTP ${req.method} ${req.url} completed`,
  customErrorMessage: (req, res, error) => `HTTP ${req.method} ${req.url} failed`,
  serializers: {
    req: pinoHttp.stdSerializers.req,
    res: pinoHttp.stdSerializers.res,
    err: pinoHttp.stdSerializers.err,
  }
});
export const contextMiddleware = (req, res, next) => {
  httpLogger(req, res, () => {
    res.setHeader("X-Request-ID", req.id);
    const storeContext = {
      reqId: req.id,
      logger: req.log
    };
    asyncLogStore.run(storeContext, next);
  });
};
```

## File: src/middlewares/upload.middleware.js
```javascript
import multer from 'multer';
import cloudinary from "../config/cloudinary.js";
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // Strictly under 5MB
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    },
}).single('avatar');
const profileUpload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith("image/"))
}).single("avatar");
export const handleAvatarUpload = (req, res, next) => {
    profileUpload(req, res, async (err) => {
        if (err) return res.status(400).json({ success: false, message: err.code === "LIMIT_FILE_SIZE" ? "Image must be under 5MB." : "Only image files are allowed." });
        if (!req.file) return next();
        try {
            const result = await new Promise((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream({ folder: "user_profiles", resource_type: "image" },
                    (error, value) => error ? reject(error) : resolve(value));
                stream.end(req.file.buffer);
            });
            req.avatar = { publicId: result.public_id, url: result.secure_url.replace('/upload/', '/upload/f_auto,q_auto/'), mimeType: req.file.mimetype };
            return next();
        } catch { return res.status(502).json({ success: false, message: "Avatar upload failed." }); }
    });
};
export const handleImageUpload = (req, res, next) => {
    upload(req, res, async (err) => {
        if (err) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ success: false, message: 'Image must be under 5MB.' });
            }
            return res.status(400).json({ success: false, message: err.message });
        }
        // STRICT REQUIREMENT: Reject the request if no file is present
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Registration failed: Profile image upload is strictly required.'
            });
        }
        try {
            const mimeType = req.file.mimetype;
            const uploadStream = cloudinary.uploader.upload_stream(
                {
                    folder: 'user_profiles',
                    resource_type: 'image',
                },
                (error, result) => {
                    if (error) {
                        return res.status(500).json({ success: false, message: 'Cloudinary upload failed.', error });
                    }
                    // Passes exactly what your auth.controller.js expects
                    req.avatar = {
                        publicId: result.public_id,
                        url: result.secure_url.replace('/upload/', '/upload/f_auto,q_auto/'),
                        mimeType: mimeType,
                    };
                    next();
                }
            );
            uploadStream.end(req.file.buffer);
        } catch (streamError) {
            return res.status(500).json({ success: false, message: 'Server upload stream error.' });
        }
    });
};
```

## File: src/middlewares/validate.middleware.js
```javascript
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({
    body: req.body || {},
    query: req.query || {},
    params: req.params || {},
  });
  if (!result.success) {
    return next(result.error);
  }
  req.body = { ...result.data.body };
  req.query = { ...result.data.query };
  req.params = { ...result.data.params };
  next();
};
```

## File: src/models/academicSubjectReport.model.js
```javascript
import mongoose from "mongoose";
import { serverConfig } from "../config/env.js";
// ==========================================
// 1. MCQ CHAPTER (catalog totals + user progress)
// ==========================================
const mcqChapterSchema = new mongoose.Schema(
    {
        chapter: { type: Number, required: true },
        // STATIC CATALOG (written once at initialization)
        total_questions: { type: Number, default: 0, min: 0 },
        // USER PROGRESS
        right_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Mcq" }], default: [] },
        wrong_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Mcq" }], default: [] },
        wrong_answers: { type: Map, of: String, default: {} },
        total_right_answer: { type: Number, default: 0, min: 0 },
        total_wrong_answer: { type: Number, default: 0, min: 0 }
    },
    { _id: false }
);
// ==========================================
// 2. CQ TOPIC (practice pattern)
// ==========================================
const cqTopicSchema = new mongoose.Schema(
    {
        topic_id: { type: String, required: true },        // practice_pattern_id
        topic_name: { type: String, required: true },      // practice_pattern_label
        // STATIC CATALOG
        total_questions: { type: Number, default: 0, min: 0 },
        total_unique_questions: { type: Number, default: 0, min: 0 },
        unique_question_ids: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Cq" }], default: [] },
        frequency_rank: { type: Number, default: null },
        frequency_count: { type: Number, default: null },
        most_frequent: { type: Boolean, default: false },
        // USER PROGRESS (frontend intersects with unique_question_ids to know unique completion)
        completed_questions_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Cq" }], default: [] }
    },
    { _id: false }
);
// ==========================================
// 3. CQ CHAPTER
// ==========================================
const cqChapterSchema = new mongoose.Schema(
    {
        chapter: { type: Number, required: true },
        // STATIC CATALOG
        total_cqs: { type: Number, default: 0, min: 0 },
        total_unique_cqs: { type: Number, default: 0, min: 0 },
        // Every unique CQ id in this chapter (the "unique mode" playlist)
        unique_cqs_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Cq" }], default: [] },
        topics: { type: Map, of: cqTopicSchema, default: {} },
        // USER PROGRESS
        completed_cqs_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Cq" }], default: [] },
        completed_unique_cqs_pool: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Cq" }], default: [] }
    },
    { _id: false }
);
// ==========================================
// 4. MAIN UNIFIED REPORT
// ==========================================
const academicSubjectReportSchema = new mongoose.Schema(
    {
        user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        subject_code: { type: String, required: true, trim: true },
        // Set only after the FULL catalog (all chapters + all topics) has been persisted.
        initialized_at: { type: Date, default: null },
        mcq: { chapters: { type: [mcqChapterSchema], default: [] } },
        cq: { chapters: { type: [cqChapterSchema], default: [] } }
    },
    {
        timestamps: true,
        autoIndex: serverConfig.env !== "production"
    }
);
academicSubjectReportSchema.index(
    { user_id: 1, subject_code: 1 },
    { unique: true, name: "unique_user_subject_report" }
);
academicSubjectReportSchema.index({ user_id: 1 }, { name: "user_reports_lookup" });
export const AcademicSubjectReport = mongoose.model("AcademicSubjectReport", academicSubjectReportSchema);
```

## File: src/models/chat.model.js
```javascript
// src/models/chat.model.js
import mongoose from "mongoose";
import { serverConfig } from "../config/env.js";
// 🚀 OPTIMIZATION: New dedicated collection for messages.
// This completely eliminates the $push + $slice write amplification on the Chat document.
const messageSchema = new mongoose.Schema({
    chatKey: { type: String, required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now }
}, { 
    timestamps: false,
    autoIndex: serverConfig.env !== "production" 
});
// Compound index for lightning-fast chat history retrieval
messageSchema.index({ chatKey: 1, createdAt: -1 });
export const Message = mongoose.model("Message", messageSchema);
const chatSchema = new mongoose.Schema({
    participants: { type: [mongoose.Schema.Types.ObjectId], required: true },
    chatKey: { type: String, required: true, unique: true, sparse: true },
    // 🛡️ LEGACY FALLBACK: Kept strictly for reading pre-migration data. 
    // New messages are NO LONGER written here.
    messages: { type: [new mongoose.Schema({
        sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        text: { type: String, required: true, maxlength: 500 },
        createdAt: { type: Date, default: Date.now }
    }, { _id: true })], default: [] }
}, { timestamps: true, autoIndex: serverConfig.env !== "production" });
chatSchema.index({ participants: 1 });
export const Chat = mongoose.model("Chat", chatSchema);
```

## File: src/models/session.model.js
```javascript
import mongoose from "mongoose";
import crypto from "crypto";
const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    hashedRefreshToken: {
      type: String,
      default: null
    },
    userAgent: {
      type: String,
      required: true,
      trim: true
    },
    ipAddress: {
      type: String,
      required: true,
      trim: true
    },
    isValid: {
      type: Boolean,
      default: true,
      required: true
    },
    expiresAt: {
      type: Date,
      required: true
    }
  },
  {
    timestamps: true
  }
);
sessionSchema.index({ user: 1, isValid: 1 });
sessionSchema.index({ hashedRefreshToken: 1 }, { sparse: true });
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.pre("save", async function () {
  if (!this.isModified("hashedRefreshToken") || !this.hashedRefreshToken) {
    return;
  }
  if (this.hashedRefreshToken.length === 64 && /^[a-f0-9]{64}$/.test(this.hashedRefreshToken)) {
    return;
  }
  this.hashedRefreshToken = crypto
    .createHash("sha256")
    .update(this.hashedRefreshToken)
    .digest("hex");
});
sessionSchema.methods.isRefreshTokenCorrect = async function (plainToken) {
  if (!this.hashedRefreshToken || !plainToken) return false;
  const hashedInput = crypto
    .createHash("sha256")
    .update(plainToken)
    .digest();
  const storedHash = Buffer.from(this.hashedRefreshToken, "hex");
  return storedHash.length === hashedInput.length && crypto.timingSafeEqual(hashedInput, storedHash);
};
export const Session = mongoose.model("Session", sessionSchema);
```

## File: src/modules/academic/academic.constants.js
```javascript
export const ACADEMIC_LIMITS = Object.freeze({
    MAX_BATCH_SIZE: 100,
    DEFAULT_PAGE_SIZE: 50,
    MAX_PAGE_SIZE: 600,
    CHAPTER_READ_PAGE_SIZE: 50,
    MAX_CHAPTER_READ_PAGE_SIZE: 100,
    MAX_QUESTION_ID_LENGTH: 24,
    SUBJECT_CODE_MAX_LENGTH: 32
});
export const ACADEMIC_ANSWER_KEYS = Object.freeze(["ক", "খ", "গ", "ঘ"]);
export const ACADEMIC_ELIGIBLE_QUESTION_FILTER = Object.freeze({
    "verification.status": { $ne: "rejected" }
});
```

## File: src/modules/admin/admin.announcement.js
```javascript
// src/modules/admin/admin.announcement.js
import { getBattleNamespace, getChatNamespace, getNotificationNamespace } from "../../socket/index.js";
export const broadcastAnnouncement = (message) => {
  const payload = { message, timestamp: new Date().toISOString() };
  const results = {};
  try { getBattleNamespace().emit("admin:announcement", payload); results.battle = "sent"; } 
  catch { results.battle = "namespace_unavailable"; }
  try { getChatNamespace().emit("admin:announcement", payload); results.chat = "sent"; } 
  catch { results.chat = "namespace_unavailable"; }
  try { getNotificationNamespace().emit("admin:announcement", payload); results.notification = "sent"; } 
  catch { results.notification = "namespace_unavailable"; }
  return results;
};
```

## File: src/modules/admin/admin.content.service.js
```javascript
import mongoose from "mongoose";
import { Mcq } from "../../models/mcq.model.js";
import { Cq } from "../../models/cq.model.js";
import { ApiError } from "../../utils/ApiError.js";
export const AdminContentService = {
    async getUnverifiedQuestions({ type = "mcq", page = 1, limit = 20, subjectCode, chapter }) {
        const Model = type === "cq" ? Cq : Mcq;
        const filter = { "verification.status": "unverified" };
        if (subjectCode) filter.subject_code = subjectCode;
        if (chapter) filter.chapter = Number(chapter);
        const [items, total] = await Promise.all([
            Model.find(filter)
                .select("subject_code chapter question question_number verification createdAt")
                .sort({ createdAt: 1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Model.countDocuments(filter)
        ]);
        return {
            items,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
        };
    },
    async bulkUpdateVerification({ type = "mcq", questionIds, status, note, adminId }) {
        if (!["verified", "rejected", "flagged"].includes(status)) {
            throw new ApiError(400, "Invalid verification status.");
        }
        const Model = type === "cq" ? Cq : Mcq;
        const ids = questionIds.map(id => new mongoose.Types.ObjectId(id));
        const result = await Model.updateMany(
            { _id: { $in: ids } },
            {
                $set: {
                    "verification.status": status,
                    "verification.verifiedBy": adminId,
                    "verification.verifiedAt": new Date(),
                    "verification.note": note || null
                }
            }
        );
        return { modifiedCount: result.modifiedCount };
    }
};
```

## File: src/modules/admin/admin.service.js
```javascript
// src/modules/admin/admin.service.js
import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { User } from "../../models/user.model.js";
import { AuditLog } from "../../models/auditLog.model.js";
import { Session } from "../../models/session.model.js";
import { GET_USER_ROLES, GET_USER_STATUS } from "../../constants/user.constants.js";
import { revokeUserBadgeCache } from "../profile/badges/badge.redis.js";
import { CacheService } from "../../services/cache.service.js";
import { CACHE_KEYS } from "../../constants/cache.constants.js";
const logAction = async (adminId, action, targetUserId, metadata, req) => {
    await AuditLog.create({
        adminId,
        action,
        targetUserId,
        metadata,
        ipAddress: req.ip || req.socket?.remoteAddress || null,
        userAgent: req.headers["user-agent"] || null
    });
};
export const AdminService = {
    async listUsers({ page = 1, limit = 20, search, role, status }) {
        const filter = {};
        if (role) filter.role = role;
        if (status) filter.status = status;
        if (search) {
            const regex = new RegExp(`^${search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i");
            filter.$or = [{ username: regex }, { email: regex }];
        }
        const [users, total] = await Promise.all([
            User.find(filter).select("_id username email role status tier avatar createdAt").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
            User.countDocuments(filter)
        ]);
        return { users, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
    },
    async updateUserStatus(adminId, targetUserId, newStatus, req) {
        if (String(adminId) === String(targetUserId)) throw new ApiError(400, "You cannot change your own status.").asWarn();
        const targetUser = await User.findById(targetUserId).select("_id role status");
        if (!targetUser) throw new ApiError(404, "Target user not found.");
        if (targetUser.role === GET_USER_ROLES.ADMIN && newStatus !== GET_USER_STATUS.ACTIVE) throw new ApiError(403, "Cannot restrict or ban another admin account.").asWarn();
        const previousStatus = targetUser.status;
        targetUser.status = newStatus;
        await targetUser.save();
        if (newStatus === GET_USER_STATUS.BANNED || newStatus === GET_USER_STATUS.RESTRICTED) {
            await revokeUserBadgeCache(targetUserId);
            // 🚀 OPTIMIZATION: Instantly wipe their auth cache so they are kicked out immediately
            await CacheService.del(CACHE_KEYS.AUTH_USER(targetUserId));
        }
        if (newStatus === GET_USER_STATUS.BANNED) {
            await Session.updateMany({ user: targetUserId, isValid: true }, { $set: { isValid: false } });
            await User.updateOne({ _id: targetUserId }, { $inc: { tokenVersion: 1 } });
        }
        await logAction(adminId, `USER_${newStatus}`, targetUserId, { previousStatus }, req);
        return { userId: targetUserId, status: newStatus };
    },
    async updateUserRole(adminId, targetUserId, newRole, req) {
        if (String(adminId) === String(targetUserId)) throw new ApiError(400, "You cannot change your own role.").asWarn();
        const targetUser = await User.findById(targetUserId).select("_id role");
        if (!targetUser) throw new ApiError(404, "Target user not found.");
        const previousRole = targetUser.role;
        if (previousRole === newRole) throw new ApiError(400, "User already has this role.").asWarn();
        targetUser.role = newRole;
        await targetUser.save();
        // 🚀 OPTIMIZATION: Wipe auth cache so role changes take effect immediately
        await CacheService.del(CACHE_KEYS.AUTH_USER(targetUserId));
        const actionType = newRole === GET_USER_ROLES.ADMIN ? "ROLE_PROMOTED" : "ROLE_DEMOTED";
        await logAction(adminId, actionType, targetUserId, { previousRole }, req);
        return { userId: targetUserId, role: newRole };
    },
    async listAuditLogs({ page = 1, limit = 50, action, adminId, targetUserId, startDate, endDate }) {
        const filter = {};
        if (action) filter.action = action;
        if (adminId) filter.adminId = adminId;
        if (targetUserId) filter.targetUserId = targetUserId;
        if (startDate || endDate) {
            filter.createdAt = {};
            if (startDate) filter.createdAt.$gte = new Date(startDate);
            if (endDate) filter.createdAt.$lte = new Date(endDate);
        }
        const [logs, total] = await Promise.all([
            AuditLog.aggregate([
                { $match: filter },
                { $lookup: { from: User.collection.name, localField: "adminId", foreignField: "_id", as: "adminDoc" } },
                { $lookup: { from: User.collection.name, localField: "targetUserId", foreignField: "_id", as: "targetDoc" } },
                { $unwind: { path: "$adminDoc", preserveNullAndEmptyArrays: true } },
                { $unwind: { path: "$targetDoc", preserveNullAndEmptyArrays: true } },
                { $project: { adminId: { _id: "$adminDoc._id", username: "$adminDoc.username" }, targetUserId: { _id: "$targetDoc._id", username: "$targetDoc.username" }, action: 1, metadata: 1, ipAddress: 1, userAgent: 1, createdAt: 1, updatedAt: 1 } },
                { $sort: { createdAt: -1 } },
                { $skip: (page - 1) * limit },
                { $limit: limit }
            ]),
            AuditLog.countDocuments(filter)
        ]);
        return { logs, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
    }
};
```

## File: src/modules/admin/admin.support.service.js
```javascript
// src/modules/admin/admin.support.service.js
import mongoose from "mongoose";
import { User } from "../../models/user.model.js";
import { BattleReport } from "../../models/battleReport.model.js";
import { BattleHistory } from "../../models/battleHistory.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { getUserBadges } from "../profile/badges/badge.redis.js";
export const AdminSupportService = {
  async getUserSupportData(userId) {
    if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, "Invalid user ID.");
    const [user, report, badges, recentBattles] = await Promise.all([
      User.findById(userId).select("-password").lean(),
      BattleReport.findOne({ user_id: userId }).lean(),
      getUserBadges(userId),
      BattleHistory.find({ players: userId })
        .sort({ createdAt: -1 })
        .limit(10)
        .select("battleId subject_code chapter winner scores finalizedAt isBot")
        .lean()
    ]);
    if (!user) throw new ApiError(404, "User not found.");
    return { user, battleReport: report, badges, recentBattles };
  }
};
```

## File: src/modules/auth/auth.mobile.controller.js
```javascript
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import { AuthService } from "./auth.service.js";
import { User } from "../../models/user.model.js";
import { consumeMobileGoogleCode, isAllowedMobileRedirect } from "../../utils/mobileGoogleAuth.js";
export const AuthMobileController = {
    googleExchange: asyncHandler(async (req, res) => {
        const { code, redirect } = req.body || {};
        const userId = await consumeMobileGoogleCode({ code, redirect });
        if (!userId) {
            throw new ApiError(400, "লগইন কোডের মেয়াদ শেষ বা কোডটি সঠিক নয়। আবার চেষ্টা করুন.");
        }
        if (!isAllowedMobileRedirect(redirect)) {
            throw new ApiError(400, "Invalid mobile redirect.");
        }
        const user = await User.findById(userId);
        if (!user) {
            throw new ApiError(400, "ব্যবহারকারী পাওয়া যায়নি.");
        }
        const sessionDetails = {
            userAgent: req.headers["user-agent"] || "unknown",
            ipAddress: req.ip || req.socket.remoteAddress || "unknown"
        };
        const result = await AuthService.handleGoogleSession(user, sessionDetails);
        // NEW: Handle mandatory password setup for mobile
        if (result.requiresPasswordSetup) {
            return res.status(200).json(new ApiResponse(200, {
                requiresPasswordSetup: true,
                setupToken: result.setupToken,
                email: result.email
            }, "Password setup required."));
        }
        return res.status(200).json(new ApiResponse(200, {
            accessToken: result.accessToken,
            refreshToken: result.rawRefreshToken,
            userProfile: result.userProfile
        }, "Google login successful."));
    })
};
```

## File: src/modules/auth/auth.validator.js
```javascript
import { z } from 'zod';
const educationProfileFields = {
  education_level: z.enum(["SSC", "HSC", "SCHOOL"], { required_error: "Education level is required." }),
  education_year: z.coerce.number().int().min(1).max(8),
  education_stream: z.enum(["SCIENCE", "ARTS", "COMMERCE"], { required_error: "Education stream is required." })
};
const validateEducationYear = (education, context) => {
  if (education.education_level !== "SCHOOL" && education.education_year > 2) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["education_year"],
      message: "SSC and HSC classes must use year 1 or 2."
    });
  }
};
export const AuthValidator = {
  registerSchema: z.object({
    body: z.object({
      username: z.string().trim().min(3, "Username must contain 3 characters."),
      email: z.string().trim().toLowerCase().email("Invalid email address."),
      password: z.string().trim().min(8, "Password must contain at least 8 characters."),
      ...educationProfileFields
    }).superRefine(validateEducationYear)
  }),
  loginSchema: z.object({
    body: z.object({
      email: z.string().trim().toLowerCase().email("Invalid email address."),
      password: z.string().trim().min(4, "Invalid password.") // Kept at 4 so legacy users can still log in
    })
  }),
  resetPasswordSchema: z.object({
    params: z.object({
      token: z.string().trim().length(64, "Invalid token format.").regex(/^[a-f0-9]+$/, "Invalid token format.")
    }),
    body: z.object({
      password: z.string().trim().min(8, "Password must be at least 8 characters long.").max(100, "Password is too long.")
    })
  }),
  verifyEmailSchema: z.object({
    params: z.object({
      token: z.string().trim().length(64, "Invalid token format.").regex(/^[a-f0-9]+$/, "Invalid token format.")
    }),
  }),
  forgotPasswordSchema: z.object({
    body: z.object({
      email: z.string().trim().toLowerCase().email("Invalid email address."),
    })
  }),
  changePasswordSchema: z.object({
    body: z.object({
      currentPassword: z.string().trim().min(4, "Password must be at least 4 characters long.").max(100, "Password is too long."),
      newPassword: z.string().trim().min(8, "Password must be at least 8 characters long.").max(100, "Password is too long.")
    })
  }),
  emailSchema: z.object({
    body: z.object({
      email: z.string().trim().toLowerCase().email("Invalid email address.")
    })
  }),
  setPasswordSchema: z.object({
    body: z.object({
      token: z.string().trim().min(1, "Setup token is required."),
      password: z.string().trim().min(8, "Password must be at least 8 characters long.").max(100, "Password is too long."),
      ...educationProfileFields
    }).superRefine(validateEducationYear)
  }),
};
```

## File: src/modules/auth/passwordReset.utils.js
```javascript
export const hasPasswordCredential = (user) =>
    typeof user?.password === "string" && user.password.length > 0;
```

## File: src/modules/battle/battle.answers.js
```javascript
import { ApiError } from "../../utils/ApiError.js";
import { BATTLE_TTL_SECONDS } from "./battle.constants.js";
import { BATTLE_KEYS, SUBMIT_BATTLE_ANSWER_SCRIPT, redisCall } from "./battle.redis.js";
const ERROR_MESSAGES = Object.freeze({
    MISSING: [404, "Battle is no longer available."],
    CORRUPT: [500, "Battle state is corrupted."],
    NOT_ACTIVE: [409, "Battle is not accepting answers."],
    STALE: [409, "That question is no longer active."],
    NOT_PLAYER: [403, "You are not a participant in this battle."],
    BAD_QUESTION: [500, "Battle question state is invalid."],
    BAD_ANSWER: [400, "Answer is not a valid option."],
    TIME_EXPIRED: [409, "The time to answer this question has expired."],
    DUPLICATE: [409, "You have already answered this question."]
});
export const recordBattleAnswer = async ({ battleId, userId, questionIndex, answer }) => {
    const result = await redisCall(
        SUBMIT_BATTLE_ANSWER_SCRIPT,
        [BATTLE_KEYS.payload(battleId)],
        [
            userId,
            String(questionIndex),
            answer,
            String(BATTLE_TTL_SECONDS.ROUND_TIMEOUT),
            String(BATTLE_TTL_SECONDS.BATTLE_STATE)
        ]
    );
    if (result[0] !== "OK" && result[0] !== "DUPLICATE") {
        const [statusCode, message] = ERROR_MESSAGES[result[0]] || [500, "Answer submission failed."];
        throw new ApiError(statusCode, message);
    }
    // 🚀 OPTIMIZATION: The Lua script already had the state decoded, so it hands
    // back the routing metadata. Callers no longer re-fetch the whole payload.
    let meta = null;
    if (typeof result[5] === "string") {
        try {
            meta = JSON.parse(result[5]);
        } catch {
            meta = null;
        }
    }
    return {
        answeredCount: Number(result[1]),
        playerCount: Number(result[2]),
        correct: result[3] === "1",
        correctAnswer: result[4],
        duplicate: result[0] === "DUPLICATE",
        meta
    };
};
```

## File: src/modules/battle/battle.bot-chat.dialogues.js
```javascript
import { randomInt } from "node:crypto";
import { readFileSync } from "node:fs";
import natural from "natural";
import { BATTLE_BOT_CHAT } from "./battle.constants.js";
export const BOT_CHAT_PERSONALITIES = Object.freeze([
    "casual_college_student",
    "competitive_tryhard",
    "laid_back_gamer"
]);
const phrases = (prefix, texts) => Object.freeze(
    texts.map((text, index) => Object.freeze({ id: `${prefix}-${index + 1}`, text }))
);
export const BOT_CHAT_DIALOGUE_BANK = Object.freeze({
    casual_college_student: Object.freeze({
        greeting: phrases("casual-greeting", [
            "hey bhai kemon acho 😄",
            "hi bro ready?",
            "assalamu alaikum, cholo shuru kori",
            "ki obostha tomar"
        ]),
        social: phrases("casual-social", [
            "ami ekhon porar break e achi 😅",
            "college er por quiz dite boshlam",
            "tumi kon class e poro?",
            "ajke pora kemon hoise",
            "free time e ki korte bhalo lage?",
            "gaan shuno naki series dekho?",
            "exam er por ki plan?",
            "tomar favorite subject konta?",
            "ajke ki korcho, pora naki chill? 😄",
            "tumi kon gaan shobcheye beshi shuno?",
            "class shesh korei match e dhuklam 😅"
        ]),
        thanks: phrases("casual-thanks", [
            "arey welcome bhai 😄",
            "no worries, chill",
            "hehe welcome",
            "anytime!"
        ]),
        apology: phrases("casual-apology", [
            "arey thik ase, tension nai",
            "it's okay bhai 😄",
            "no worries, game e hoy",
            "chill, kichu hoy nai"
        ]),
        compliment: phrases("casual-compliment", [
            "aww thanks, tumi o bhalo khelteso 😄",
            "hehe eto praise dile focus noshto hobe 😅",
            "thanks, tomar vibe tao bhalo",
            "arey sweet kotha bolle dekhi 😄",
            "aww, cute tumi 😉"
        ]),
        flirt: phrases("casual-flirt", [
            "hehe, tomar sathe kotha bolte moja lagche 😉",
            "ei je, eto smooth kotha bolo kibhabe 😄",
            "quiz e focus korbo naki tomar charm e distract hobo 😉",
            "match jitle treat er kotha kintu mone rakhbo 😌",
            "tomar message dekhe ektu hashi chole ashlo 🙈",
            "ei confidence ta bhalo laglo, dekhi game eo ache kina 😏",
            "crush howar age match ta jiti, deal? 😉",
            "tumi emon kore bolle reply na diye thaka mushkil 😄",
            "library te pora naki amar sathe quiz, konta beshi fun? 😜",
            "tomar sathe rematch er excuse ta kharap na 😉",
            "hehe, smooth line 😉"
        ]),
        encouragement: phrases("casual-encouragement", [
            "tumi parba, next ta focus kore dao 💪",
            "nice try bhai, comeback hobei",
            "bhalo jacche, keep it up 😄",
            "ekta question diye kichu hoy na, cholo",
            "tumi parba 💪"
        ]),
        challenge: phrases("casual-challenge", [
            "challenge accepted 😄 dekhi ke jite",
            "dekha jak, kotha kom game beshi 😎",
            "haha thik ase, best ta dao",
            "ready achi, cholo shuru"
        ]),
        boredom: phrases("casual-boredom", [
            "ekta quick match dile mood fresh hobe 😄",
            "same, cholo game ta interesting kori",
            "bored hole quiz battle best 😅",
            "next question ta hoyto moja hobe",
            "same, bore lagtese 😅"
        ]),
        boundary: phrases("casual-boundary", [
            "haha chill, game ta fun rakhi 😅",
            "cholo toxic na hoye match e focus kori",
            "thik ase, next question e dekha jak",
            "no stress bhai, just game 😄",
            "chill, gali dio na"
        ]),
        feeling: phrases("casual-feeling", [
            "uff, bujhlam 😅 ektu break nile bhalo lagbe",
            "tension nio na, ekta question kore dekho",
            "ajke din ta rough geleo match ta chill rakhi 😌",
            "same feeling hoy majhe majhe, next ta dekhi",
            "tumi chaile game er por ektu rest nio",
            "no pressure bhai, fun er jonnoi kheltasi",
            "uff, bujhlam 😔"
        ]),
        farewell: phrases("casual-farewell", [
            "jao tahole, bhalo theko 😄",
            "bye bye, abar match hobe 😉",
            "good game, pore abar dekha hobe",
            "take care, porashonao koro 😅",
            "see you next battle 👋",
            "bye, pore dekha 👋"
        ]),
        teasing: phrases("casual-teasing", [
            "haha beshi confidence dekhi 😄",
            "ei banter ta bhalo, gameplay o dekhao 😉",
            "noob ke bolcho? scoreboard dekho 👀",
            "friendly roast naki? ami ready 😌",
            "haha thik ase, next round e prove koro",
            "kotha shundor, answer tao shundor hok 😜",
            "haha, noob naki? 😜"
        ]),
        study: phrases("casual-study", [
            "exam er age ei chapter ta revise kortesi",
            "ei topic ta amar o ektu tough lage",
            "porashona choltesey motamuti 😄",
            "chapter ta age porechilam, dekhi mone ase kina"
        ]),
        difficulty: phrases("casual-difficulty", [
            "question ta ektu tricky chilo 😅",
            "ei topic ta confuse kore dey",
            "option gula close close chilo",
            "eta ami o sure chilam na",
            "hmm, tough question 😅"
        ]),
        game_state: phrases("casual-game", [
            "score ta close hoye jacche 👀",
            "bhalo khelteso bhai",
            "ei round ta important",
            "ekta vul hoilei game ghure jabe 😅"
        ]),
        winning: phrases("casual-winning", [
            "ekhon lead e asi, kintu ekhono baki 😅",
            "score e ektu age asi 👀",
            "comeback er chance ase ekhono",
            "lead e achi 👀"
        ]),
        losing: phrases("casual-losing", [
            "ektu pichiye asi, next ta thik korte hobe",
            "nice streak bhai, ami catch up kortesi 😅",
            "score ta ghurai dite hobe",
            "ekhono koyekta question baki, dekhi",
            "comeback korte hobe 💪"
        ]),
        winning_streak: phrases("casual-winning-streak", [
            "duita right por por hoise, valo jacche 😄",
            "streak ta dhore rakhte hobe",
            "lagatar thik hocche, nice"
        ]),
        losing_streak: phrases("casual-losing-streak", [
            "tomar streak ta bhalo jacche 👀",
            "duita right por por, nice bhai",
            "ekhon amake catch up korte hobe",
            "catch up kortesi 😅"
        ]),
        close_call: phrases("casual-close", [
            "last question ta decide korbe mone hoy",
            "gg, ekdom close match 🔥",
            "final round e focus kori",
            "last one! 👀"
        ]),
        round_won: phrases("casual-round-won", [
            "yes, ei round ta amar holo 😄 next tao easy na",
            "ei question ta thik kore fellam, finally 😅",
            "nice, ei round e ek point egiye gelam",
            "ei bar ami age, dekhi next round e ki hoy 👀",
            "yes, point amar 😄"
        ]),
        round_lost: phrases("casual-round-lost", [
            "uff, ei round ta miss korlam 😅 next ta amar",
            "oh, ei round eo ami here gelam naki 😭 comeback korte hobe",
            "eta tomar round, next ta niye dekhi 😄",
            "ekta round gelo, match ekhono baki 👀",
            "uff, miss korlam 😅"
        ]),
        round_tied: phrases("casual-round-tied", [
            "dujon e thik! ei round ta fair holo 😄",
            "same answer, bhalo korecho 👏",
            "ei round e keu kauke charlo na 😅",
            "nice, dujon e point nilam",
            "dujon e point 😄"
        ]),
        round_missed: phrases("casual-round-missed", [
            "dujoner e miss holo naki 😅 next ta thik kori",
            "uff, keu point pelam na ei round e",
            "question ta amader dujoner kei confuse korlo 😄",
            "ei round ta gelo, cholo next ta dhori",
            "dujon e miss 😅"
        ]),
        fallback: phrases("casual-fallback", [
            "hmm bujhlam",
            "accha 😄",
            "hmm dekhi ki hoy",
            "thik ase, cholo",
            "bujhte parsi",
            "ekdom neutral, next question e focus kori",
            "haha accha, dekhi next e ki hoy",
            "hmm thik ase, chill 😌",
            "bujhlam bhai, cholo kheli"
        ])
    }),
    competitive_tryhard: Object.freeze({
        greeting: phrases("tryhard-greeting", [
            "ready? easy match hobe na 😤",
            "lets go, full focus",
            "gg er age game ta hok"
        ]),
        social: phrases("tryhard-social", [
            "match er moddhe full focus bhai",
            "age game shesh kori 😅",
            "ami leaderboard er jonno grind kortesi",
            "class er por practice kortesi, rank ta barate hobe",
            "favorite subject? quiz e jeta ashe oitai 😤",
            "age game, bhai 😤"
        ]),
        thanks: phrases("tryhard-thanks", [
            "welcome, ekhon focus 😤",
            "no problem, next question",
            "thik ase, cholo kheli",
            "welcome bhai"
        ]),
        apology: phrases("tryhard-apology", [
            "thik ase, game e hoy",
            "no worries, focus back",
            "all good, next question",
            "problem nai, cholo"
        ]),
        compliment: phrases("tryhard-compliment", [
            "thanks, scoreboard e dekha jak 😤",
            "appreciate it, focus thakuk",
            "hehe thanks, game ta age shesh kori",
            "thanks, tumi o bhalo khelteso"
        ]),
        flirt: phrases("tryhard-flirt", [
            "smooth line 😄 ekhon dekhi score diye impress korte paro kina 😉",
            "tomar sathe kotha bolle focus challenge hoye jay 😅",
            "match jitle coffee treat er proposal consider korbo 😉",
            "ei charm diye opponent distract kora allowed na 😏",
            "cute confidence, but ami easy te harbo na 😤",
            "rematch er excuse ta besh bhalo banale 😉",
            "scoreboard e jitle extra points na, maybe extra smile 😄",
            "tumi flirt koro, ami lead dhori—fair deal? 😌",
            "tomar banter er jonno alada leaderboard chai 😄",
            "age quiz e win, tarpor tomar smooth talk shunbo 😉",
            "smooth move 😉"
        ]),
        encouragement: phrases("tryhard-encouragement", [
            "good effort, next ta dhoro",
            "comeback possible, focus 😤",
            "keep going, match ekhono baki",
            "nice, pressure maintain koro",
            "you got this 💪"
        ]),
        challenge: phrases("tryhard-challenge", [
            "challenge accepted, dekhi score e",
            "kotha pore, age match 😤",
            "bring it on, focus on",
            "dekha jak ke better prepared",
            "bring it on 😤"
        ]),
        boredom: phrases("tryhard-boredom", [
            "tahole match ta interesting kori 😤",
            "focus dile time chole jabe",
            "next question ta tough hote pare",
            "cholo, boring thakbe na"
        ]),
        boundary: phrases("tryhard-boundary", [
            "game e focus kori, personal na",
            "let's keep it respectful and play",
            "thik ase, next question e dekha jak",
            "no drama, just the match 😤",
            "keep it respectful"
        ]),
        feeling: phrases("tryhard-feeling", [
            "pressure nio na, ekta kore question",
            "rough round, reset kore next ta dao",
            "tired hole break nio, match ta chill",
            "tension korona, ekhono comeback possible",
            "focus on what you can control 😤",
            "bujhlam, tough 😕"
        ]),
        farewell: phrases("tryhard-farewell", [
            "gg, abar rematch hobe",
            "bye, next time score ta amar hobe 😤",
            "good game, take care",
            "see you on the leaderboard",
            "pore abar kheli, bye"
        ]),
        teasing: phrases("tryhard-teasing", [
            "trash talk noted, answer dao ekhon 😤",
            "confidence bhalo, dekhi score e",
            "haha, match diye prove koro",
            "friendly banter choluk, focus o thakuk",
            "nice try, amar focus noshto hobe na 😄",
            "haha, nice try 😏"
        ]),
        study: phrases("tryhard-study", [
            "ei chapter ta revise kora ase",
            "question gula dekhi kemon ase",
            "porar sathe practice o lagbe",
            "prep cholche 😤"
        ]),
        difficulty: phrases("tryhard-difficulty", [
            "option gula tricky chilo, next ta clear",
            "eta miss korle cholbe na 😤",
            "question ta tough chilo",
            "concept ta ektu ghuriye dise"
        ]),
        game_state: phrases("tryhard-game", [
            "ek point er lead, ekhono sesh na",
            "comeback possible, dekho 😤",
            "nice answer, next ta amar",
            "score check koro 👀"
        ]),
        winning: phrases("tryhard-winning", [
            "lead e asi, keep focus",
            "ekhon advantage amar",
            "aro ekta right lagbe"
        ]),
        losing: phrases("tryhard-losing", [
            "pichiye asi, comeback korte hobe",
            "nice streak, kintu game ekhono baki",
            "score gap komabo 😤",
            "next question ta miss kora jabe na"
        ]),
        winning_streak: phrases("tryhard-winning-streak", [
            "two in a row, keep the streak 😤",
            "streak ta maintain korte hobe",
            "lagatar right, focus on"
        ]),
        losing_streak: phrases("tryhard-losing-streak", [
            "tomar streak strong, next ta dekhi",
            "consecutive right, bhalo",
            "catch up korte hobe 😤"
        ]),
        close_call: phrases("tryhard-close", [
            "final question, no mistake",
            "close game, focus!",
            "gg hobe mone hocche 🔥"
        ]),
        round_won: phrases("tryhard-round-won", [
            "round ta amar, clean answer 😤",
            "good, ekta point secure. next!",
            "ei round e lead nilam, maintain korte hobe",
            "correct. momentum ta dhore rakhi",
            "point secured 😤"
        ]),
        round_lost: phrases("tryhard-round-lost", [
            "ugh, oi round ta miss korlam. next ta focus",
            "ei round ta tomar holo, comeback ekhono possible 😤",
            "wrong call from me, next question e recover korbo",
            "ek round harlam bole match shesh na",
            "uff, miss korlam 😤"
        ]),
        round_tied: phrases("tryhard-round-tied", [
            "dujon e correct, decent round",
            "same point, next round e lead nibo 😤",
            "draw for now. focus on the next one",
            "well played, ekhon next question",
            "same point 😤"
        ]),
        round_missed: phrases("tryhard-round-missed", [
            "dujoner answer e vul, next e focus 😤",
            "no point this round, reset",
            "question ta dujon kei outsmart korlo",
            "missed chance for both, next!",
            "dujon e miss 😅"
        ]),
        fallback: phrases("tryhard-fallback", [
            "hmm, bujhlam",
            "accha, next question",
            "dekhi ki hoy",
            "fair enough",
            "thik ase, focus kori",
            "noted 😤",
            "accha, chat pore kori—ei question ta important",
            "hmm, next ta miss kora jabe na"
        ])
    }),
    laid_back_gamer: Object.freeze({
        greeting: phrases("gamer-greeting", [
            "yo 😎",
            "hey hey 🎮",
            "cholo play kori"
        ]),
        social: phrases("gamer-social", [
            "chill kortesi 😌",
            "game e focus dao age",
            "break er moddhe ekta match 🎮",
            "gaan shunte shunte kheltasi 🎧",
            "class shesh, ekhon full game mode 😎"
        ]),
        thanks: phrases("gamer-thanks", [
            "anytime 😎",
            "welcome 🎮",
            "all good 😌",
            "hehe no worries"
        ]),
        apology: phrases("gamer-apology", [
            "all good 😌",
            "no worries, chill",
            "hoyei thake 😅",
            "it's okay 🎮"
        ]),
        compliment: phrases("gamer-compliment", [
            "aww thanks 😎",
            "hehe you're nice 🎮",
            "thanks, good vibes 😄",
            "smooth compliment 👀"
        ]),
        flirt: phrases("gamer-flirt", [
            "hehe, cute 😄 tomar sathe duo queue dile moja hoto 😉",
            "smooth 😎 rematch er invite ta accept korlam",
            "tomar vibe ta lobby thekei alada lagche 😏",
            "game seshe ekta virtual coffee? ☕😉",
            "flirty vibes unlocked, focus bar ta ektu komlo 😅",
            "tumi emon bolle ami emote diye reply dibo 😌",
            "crush alert naki just good banter? 👀",
            "tomar sathe khelle lose korleo rage hobo na maybe 😄",
            "cute kotha, ekhon cute gameplay dekhao 😉",
            "rematch er por playlist share korba? 🎧",
            "cute move 😉"
        ]),
        encouragement: phrases("gamer-encouragement", [
            "you got this 💪",
            "nice try, next one 🎮",
            "comeback time 😎",
            "keep going 😄"
        ]),
        challenge: phrases("gamer-challenge", [
            "challenge accepted 🎮",
            "say less, let's play 😎",
            "dekha jak 👀",
            "bring it on 😄"
        ]),
        boredom: phrases("gamer-boredom", [
            "quick match? 🎮",
            "same, let's make it fun 😎",
            "next question incoming 👀",
            "game ta ektu spice kori 😄"
        ]),
        boundary: phrases("gamer-boundary", [
            "chill, fun thaki 😌",
            "let's keep it friendly 🎮",
            "no stress, just a game",
            "next question e focus 😎"
        ]),
        feeling: phrases("gamer-feeling", [
            "oof, take it easy 😌",
            "one round at a time, you got this",
            "rest break sounds good tbh",
            "no pressure, just vibes 🎮",
            "rough day? hope the next question helps 😄",
            "uff, same 😔"
        ]),
        farewell: phrases("gamer-farewell", [
            "gg, catch you next match 👋",
            "bye, keep the good vibes 😎",
            "later! rematch sometime?",
            "take care, gamer 🎮",
            "see you in the next lobby"
        ]),
        teasing: phrases("gamer-teasing", [
            "haha big talk 😎",
            "friendly roast accepted 🎮",
            "noob? check the scoreboard 👀",
            "banter level up 😄",
            "prove it in the next round 😉"
        ]),
        study: phrases("gamer-study", [
            "ektu revise kore ashlam",
            "dekhi memory kaj kore kina 😅",
            "study mode on 📚"
        ]),
        difficulty: phrases("gamer-difficulty", [
            "that one was tricky 😅",
            "question ta tough chilo 🎮",
            "close options 👀",
            "brain laglo ektu"
        ]),
        game_state: phrases("gamer-game", [
            "oof close 👀",
            "nice one 🔥",
            "gg ekhono baki",
            "chill, next round 😎"
        ]),
        winning: phrases("gamer-winning", [
            "lead ta hold kori",
            "nice, score e age 🎮",
            "going smooth"
        ]),
        losing: phrases("gamer-losing", [
            "comeback time 😅",
            "ektu pichone, chill",
            "next round e ghurabo",
            "still in the game 🎮"
        ]),
        winning_streak: phrases("gamer-winning-streak", [
            "on a little streak 😎",
            "two in a row 🎮",
            "streak feels good"
        ]),
        losing_streak: phrases("gamer-losing-streak", [
            "your streak is kinda nice 👀",
            "back to back right, gg",
            "comeback time 😅"
        ]),
        close_call: phrases("gamer-close", [
            "last one 👀",
            "gg wp 🎮",
            "final round lets go"
        ]),
        round_won: phrases("gamer-round-won", [
            "clean! ei round ta amar 😎",
            "got that one 🎮 next?",
            "point secured, chill 😌",
            "nice, amar answer ta kaj korlo"
        ]),
        round_lost: phrases("gamer-round-lost", [
            "oof, ei round ta miss 😅",
            "that one got me, comeback time 🎮",
            "tomar round 👏 next ta dekhi",
            "welp, ekta round gelo. still in game 😎",
            "oof, next round 🎮"
        ]),
        round_tied: phrases("gamer-round-tied", [
            "double correct, nice 👏",
            "same score this round 😎",
            "dujon e point nilam 🎮",
            "clean draw, next one!"
        ]),
        round_missed: phrases("gamer-round-missed", [
            "oof, dujon e miss korlam 😅",
            "no points that round 🎮 next one",
            "question ta boss fight chilo naki 👀",
            "we both whiffed that one 😎",
            "dujon e miss 😅"
        ]),
        fallback: phrases("gamer-fallback", [
            "hmm 😌",
            "accha 🎮",
            "dekhi ki hoy",
            "fair",
            "okay okay 😎",
            "all good",
            "lol bujhlam 😅",
            "hmm, next round e dekha jak 🎮"
        ])
    })
});
export const createBotChatProfile = (getRandomInt = randomInt) => ({
    personality: BOT_CHAT_PERSONALITIES[getRandomInt(0, BOT_CHAT_PERSONALITIES.length)],
    canProactivelyChat: getRandomInt(0, 100) < BATTLE_BOT_CHAT.TALKATIVE_CHANCE_PERCENT
});
export const BOT_CHAT_INTENT_EXAMPLES = Object.freeze({
    greeting: [
        "hey there", "good morning", "hello bro ready", "kemon acho bhai", "ki obostha re",
        "assalamu alaikum", "hey kmn aso", "ki khobor bhai", "what's up",
        "how's it going", "good afternoon",
        "হ্যালো কেমন আছো", "সালাম কেমন আছো", "কি খবর তোমার"
    ],
    social: [
        "what do you do for fun", "tell me about your hobbies", "which college do you go to",
        "free time e ki koro", "tomar favorite game ki", "tumi kothay thako",
        "tumi kon class e poro", "ajke ki korcho", "what are you up to today",
        "তোমার শখ কী", "তুমি কোন কলেজে পড়ো", "অবসরে কী করো",
        "তুমি কোথায় থাকো", "তোমার বাসা কোথায়",
        "where are you from", "what do you like doing", "what kind of music do you like",
        "tumi ki gaan shuno", "tomar bari kothay", "tumi ki koro",
        "kon varsity te poro"
    ],
    thanks: [
        "thank you so much", "thnx bhai", "onek dhonnobad", "really appreciate it",
        "thanks for helping me", "onek thanks re", "ty for that", "thanks a lot",
        "অনেক ধন্যবাদ", "সাহায্যের জন্য ধন্যবাদ", "তোমাকে অসংখ্য ধন্যবাদ",
        "কৃতজ্ঞতা জানাই", "তোমাকে ধন্যবাদ",
        "help korar jonno thanks", "onek thanks bhai"
    ],
    apology: [
        "my bad sorry", "amar bhul hoyeche", "maf kore dio", "i am really sorry",
        "sorry bhai vul hoye gese", "amar dosh chilo", "forgive me please",
        "sorry about that", "দুঃখিত ভুল হয়েছে", "আমাকে মাফ করে দিও", "ভুলটা আমার হয়েছে",
        "sorry bhai vul hoise", "maf kore dao"
    ],
    compliment: [
        "you played really well", "tomar vibe bhalo", "onek cute lagcho",
        "you are really good at this", "nice shot well played", "thanks you are cute",
        "তুমি খুব ভালো খেলেছ", "তোমার ব্যবহার ভালো", "তোমাকে বেশ সুন্দর লাগছে",
        "you are a great player", "nice gameplay", "well played",
        "তোমার খেলাটা দারুণ", "দারুণ খেলেছ",
        "valo khelso bhai", "tomar vibe valo"
    ],
    flirt: [
        "want to go on a coffee date", "tomar upor crush kheyechi", "tumi ki single",
        "i think i have a crush on you", "tomar sathe date e jabo", "you are kinda charming",
        "will you go out with me", "would you be my date", "tomake amar bhalo lage",
        "তোমাকে বেশ পছন্দ হয়েছে", "তোমার সাথে দেখা করতে চাই", "তুমি কি সিঙ্গেল",
        "tomake valo lage", "crush kheyechi tomar upor"
    ],
    encouragement: [
        "you got this", "keep going you can win", "tumi parba", "good luck for the next one",
        "dont give up yet", "nice try keep it up", "শুভকামনা তুমি পারবে",
        "চেষ্টা চালিয়ে যাও", "হাল ছেড়ো না তুমি পারবে",
        "you can still make a comeback", "keep trying",
        "har manio na", "chesta chaliye jao"
    ],
    challenge: [
        "come on beat me", "dekhi ke jite", "easy win for me", "challenge accepted",
        "try your best against me", "ajke amake haraye dekhao", "lets see you win", "চ্যালেঞ্জ নাও",
        "দেখি কে জেতে", "পারলে আমাকে হারাও",
        "amake haraye dekhao", "challenge nibi"
    ],
    boredom: [
        "i am so bored", "bore lagtese", "ki kori ekhon", "nothing to do today",
        "this is getting boring", "ghum pacche bore lagtese", "খুব বিরক্ত লাগছে",
        "কিছু করার নেই", "আজকে খুব বোর লাগছে", "i have nothing to do",
        "bore lagtese khub", "ghum pacche"
    ],
    boundary: [
        "please stop insulting me", "dont be rude", "gali dio na",
        "stop talking to me like that", "that language is not okay", "bokachoda bolio na",
        "you stupid idiot", "you're an idiot", "stop calling me names", "dont insult me",
        "এভাবে কথা বলো না", "গালি দিও না দয়া করে", "আমাকে অপমান করা বন্ধ করো",
        "আমার সাথে এভাবে কথা বলো না", "খারাপ ব্যবহার কোরো না",
        "amar sathe evabe bolo na", "respect diye kotha bolo"
    ],
    feeling: [
        "i feel a bit stressed", "mon ta kharap", "ajke tired lagche",
        "i had a really bad day", "ektu tension hocche", "i feel nervous today",
        "আমার মন খারাপ", "আজকে খুব ক্লান্ত লাগছে", "আমি একটু চিন্তায় আছি",
        "মনটা ভালো নেই", "আজ মন খারাপ",
        "im exhausted", "tension hocche amar", "mon kharap",
        "tired lagtese"
    ],
    farewell: [
        "see you later", "gotta go bye", "pore abar dekha hobe", "good night take care",
        "i have to leave now", "bye bhai abar dekha hobe", "আবার দেখা হবে",
        "ভালো থেকো বিদায়", "আমি এখন যাই পরে কথা হবে",
        "catch you later", "talk to you tomorrow",
        "pore dekha hobe", "ekhon jai bhai"
    ],
    teasing: [
        "haha noob", "just kidding bro", "moja korlam", "you are so slow lol",
        "too easy for me", "skill issue bhai", "noob just joking", "lol easy win",
        "তোমাকে একটু tease করলাম",
        "মজা করছিলাম রাগ কোরো না", "নুব বলে মজা করলাম",
        "noob naki", "moja kortesi"
    ],
    study: [
        "exam er jonno porchi", "which subject are you studying", "chapter ta revise kortesi",
        "i have a test tomorrow", "college er pora baki ase", "ajke physics porbo",
        "পরীক্ষার জন্য পড়ছি", "এই অধ্যায়টা পড়ছি", "কালকে আমার পরীক্ষা",
        "পড়াশোনা করতে হবে", "আমি পড়তে বসেছি",
        "tomorrows exam is scary", "ajke porte boschi",
        "porashona kortesi", "exam er pressure"
    ],
    difficulty: [
        "that question was tricky", "answer ta bujhi nai", "option gula confusing",
        "i am not sure about this answer", "question ta onek tough chilo", "eta solve korte parlam na",
        "প্রশ্নটা কঠিন ছিল", "উত্তরটা বুঝতে পারিনি", "অপশনগুলো খুব গুলিয়ে যাচ্ছে",
        "i cant figure out this one", "option bujhte partesi na",
        "bujhte partesi na", "question ta tough"
    ],
    round_result: [
        "i lost that round", "ei round ta amar gelo", "round ta miss korlam",
        "i won this round", "that last round was a tie", "ei round e ami bhul korechi",
        "এই রাউন্ডে হেরে গেলাম", "এই রাউন্ডটা আমি জিতেছি", "এই রাউন্ডে দুজনেই ভুল করেছি",
        "we both got that one wrong", "ami ei round ta herechi",
        "i messed up that question", "that question cost me a point",
        "এই প্রশ্নে আমার পয়েন্ট গেল", "এই রাউন্ডে পয়েন্ট পেলাম",
        "ei round ta gel", "ami round ta jitlam"
    ],
    game_state: [
        "score is tied", "comeback korte hobe", "last question baki",
        "you are leading now", "amar streak cholche", "we are tied on points",
        "স্কোরে কে এগিয়ে", "শেষ প্রশ্নটা বাকি", "আমাকে কামব্যাক করতে হবে",
        "তুমি এগিয়ে আছ", "আমি পিছিয়ে আছি",
        "you are ahead by a point", "score e ami pichiye",
        "lead e achi", "score e pichiye"
    ],
    fallback: [
        "hmm", "accha", "okay then", "random words here", "not sure what to say",
        "hmm accha thik ase", "হুম", "আচ্ছা ঠিক আছে", "এমনি বললাম",
        "hmm thik ase", "accha dekhi", "নীল জানালা পাখি"
    ]
});
// 🚀 OPTIMIZATION: Single lookup map for word replacements to avoid 8 separate regex passes.
const REPLACEMENTS = Object.freeze({
    vlo: "bhalo", valo: "bhalo",
    kmn: "kemon",
    thnx: "thanks", thx: "thanks",
    sry: "sorry",
    porashuna: "porashona",
    vul: "bhul", bhul: "bhul",
    dhonnobad: "dhonnobad", dhonnobadh: "dhonnobad"
});
export const normalizeIntentText = (message) => message.toLowerCase()
    .normalize("NFKC")
    .replace(/[’']/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b(vlo|valo|kmn|thnx|thx|sry|porashuna|vul|bhul|dhonnobad|dhonnobadh)\b/g, (match) => REPLACEMENTS[match]);
// 🚀 OPTIMIZATION: Accepts already normalized text. Builds features directly into a Set 
// to avoid intermediate arrays, and uses direct character indexing instead of .slice().
export const tokenizeIntent = (normalizedText) => {
    const features = new Set();
    const words = normalizedText.match(/[\p{L}\p{N}]+/gu) || [];
    const wordsLen = words.length;
    for (let i = 0; i < wordsLen; i++) {
        const word = words[i];
        features.add(`w:${word}`);
        if (i < wordsLen - 1) {
            features.add(`b:${word}_${words[i + 1]}`);
        }
        const wLen = word.length;
        for (let j = 0; j <= wLen - 3; j++) {
            features.add(`c:${word[j]}${word[j + 1]}${word[j + 2]}`);
        }
    }
    return Array.from(features);
};
const modelUrl = new URL("../../../models/battle-bot-intent.json", import.meta.url);
let serializedModel;
try {
    serializedModel = JSON.parse(readFileSync(modelUrl, "utf8"));
} catch (error) {
    throw new Error(`Bot chat intent model is missing or unreadable at ${modelUrl.pathname}.`, {
        cause: error
    });
}
export const intentClassifier = natural.BayesClassifier.restore(serializedModel);
export const BOT_CHAT_TRAINING_PHRASE_COUNT = intentClassifier.docs.length;
const NEUTRAL_CHAT = new Set([
    "hmm", "hmmm", "huh", "accha", "acha", "okay", "ok", "hmm accha",
    "hmm okay", "hmm thik ase", "hmm thik ache"
]);
// 🚀 OPTIMIZATION: Combined .some() checks into a single loop with early exit.
export const classifyBotChatIntent = (message, recentMessages = []) => {
    if (typeof message !== "string") return "fallback";
    const text = normalizeIntentText(message);
    if (!text) return "fallback";
    if (NEUTRAL_CHAT.has(text) && recentMessages.length === 0) return "fallback";
    const features = tokenizeIntent(text);
    let hasKnownWord = false;
    let hasKnownBigram = false;
    for (const feature of features) {
        if (feature.startsWith("w:")) {
            if (Object.hasOwn(intentClassifier.features, feature)) hasKnownWord = true;
        } else if (feature.startsWith("b:")) {
            if (Object.hasOwn(intentClassifier.features, feature)) hasKnownBigram = true;
        }
        if (hasKnownWord && hasKnownBigram) break;
    }
    if (!hasKnownWord && !hasKnownBigram) return "fallback";
    const classifications = intentClassifier.getClassifications(features);
    const [best, second] = classifications;
    const totalScore = classifications.reduce((total, { value }) => total + value, 0);
    const bestProbability = totalScore > 0 ? best.value / totalScore : 0;
    const secondProbability = totalScore > 0 ? (second?.value || 0) / totalScore : 0;
    const confident = bestProbability >= 0.65 && (bestProbability - secondProbability) >= 0.2;
    const detectedIntent = confident ? best.label : "fallback";
    if (detectedIntent !== "fallback") return detectedIntent;
    for (const recentMessage of recentMessages.slice(-5).reverse()) {
        if (typeof recentMessage !== "string") continue;
        const recentIntent = classifyBotChatIntent(recentMessage);
        if (recentIntent !== "fallback") return recentIntent;
    }
    return "fallback";
};
export const getBotReplyChancePercent = (userTurn) => {
    const chances = BATTLE_BOT_CHAT.REACTIVE_REPLY_CHANCES_PERCENT;
    if (!Number.isSafeInteger(userTurn) || userTurn < 1) return 0;
    return chances[userTurn - 1] ?? BATTLE_BOT_CHAT.REACTIVE_REPLY_FLOOR_PERCENT;
};
export const getBotChatReplyDelay = (messageLength, userTurn, getRandomInt = randomInt) => {
    const turnOffset = Math.max(0, userTurn - 1);
    const minIncrease = Math.min(
        turnOffset * BATTLE_BOT_CHAT.REACTIVE_DELAY_MIN_INCREASE_PER_TURN_MS,
        BATTLE_BOT_CHAT.REACTIVE_DELAY_MAX_ADDITIONAL_MS
    );
    const maxIncrease = Math.min(
        turnOffset * BATTLE_BOT_CHAT.REACTIVE_DELAY_MAX_INCREASE_PER_TURN_MS,
        BATTLE_BOT_CHAT.REACTIVE_DELAY_MAX_ADDITIONAL_MS
    );
    const additionalDelay = maxIncrease > minIncrease
        ? getRandomInt(minIncrease, maxIncrease + 1)
        : minIncrease;
    return getBotChatReadDelay(messageLength, getRandomInt) + additionalDelay;
};
// 🚀 OPTIMIZATION: Avoid calling .trim().split() twice per phrase.
export const getBotChatCandidates = (personality, category) => {
    const dialogue = BOT_CHAT_DIALOGUE_BANK[personality];
    if (!dialogue) throw new TypeError(`Unsupported bot chat personality: ${personality}`);
    const candidates = dialogue[category] || dialogue.fallback;
    const isShortReply = ({ text }) => {
        const trimmed = text.trim();
        const wordCount = trimmed.split(/\s+/u).length;
        return Array.from(text).length <= BATTLE_BOT_CHAT.MAX_REPLY_LENGTH &&
            wordCount >= BATTLE_BOT_CHAT.MIN_REPLY_WORDS &&
            wordCount <= BATTLE_BOT_CHAT.MAX_REPLY_WORDS;
    };
    const shortCandidates = candidates.filter(isShortReply);
    if (shortCandidates.length) return [...shortCandidates];
    const shortFallbacks = dialogue.fallback.filter(isShortReply);
    if (!shortFallbacks.length) {
        throw new Error(`No short bot-chat phrases are configured for ${personality}.`);
    }
    return [...shortFallbacks];
};
export const contextualizeBotChatCategory = (state, category, humanUserId, roundIndex) => {
    if (category === "round_result") {
        const currentRound = Number(state.current_index);
        const currentAnswers = state.players?.map(
            (userId) => state.players_answers?.[userId]?.[currentRound]
        ) || [];
        const currentRoundComplete = currentAnswers.length > 0 &&
            currentAnswers.every((answer) => answer !== undefined);
        const completedRound = Number.isInteger(roundIndex)
            ? roundIndex
            : currentRoundComplete ? currentRound : currentRound - 1;
        const botAnswer = state.players_answers?.[state.botuserid]?.[completedRound];
        const humanAnswer = state.players_answers?.[humanUserId]?.[completedRound];
        const correctAnswer = state.questions?.[completedRound]?.answer;
        if (completedRound < 0 || correctAnswer === undefined) return "game_state";
        const botCorrect = botAnswer !== undefined && botAnswer !== null && botAnswer === correctAnswer;
        const humanCorrect = humanAnswer !== undefined && humanAnswer !== null && humanAnswer === correctAnswer;
        if (botCorrect && !humanCorrect) return "round_won";
        if (!botCorrect && humanCorrect) return "round_lost";
        return botCorrect ? "round_tied" : "round_missed";
    }
    if (category !== "game_state") return category;
    const countTrailingCorrect = (userId) => {
        const answers = state.players_answers?.[userId] || {};
        let index = Number(state.current_index);
        if (answers[index] === undefined) index -= 1;
        let count = 0;
        for (; index >= 0; index -= 1) {
            if (
                answers[index] === undefined ||
                answers[index] !== state.questions?.[index]?.answer
            ) break;
            count += 1;
        }
        return count;
    };
    if (countTrailingCorrect(state.botuserid) >= 2) return "winning_streak";
    if (countTrailingCorrect(humanUserId) >= 2) return "losing_streak";
    const botScore = Number(state.scores?.[state.botuserid] || 0);
    const humanScore = Number(state.scores?.[humanUserId] || 0);
    if (botScore > humanScore) return "winning";
    if (botScore < humanScore) return "losing";
    return "game_state";
};
export const getBotChatReadDelay = (messageLength, getRandomInt = randomInt) => {
    const upperBound = Math.min(
        BATTLE_BOT_CHAT.READ_DELAY_MAX_MS,
        BATTLE_BOT_CHAT.READ_DELAY_MIN_MS +
        Math.max(0, messageLength) * BATTLE_BOT_CHAT.READ_DELAY_PER_CHARACTER_MS
    );
    return getRandomInt(BATTLE_BOT_CHAT.READ_DELAY_MIN_MS, upperBound + 1);
};
export const getBotChatTypingDelay = (messageLength) => Math.min(
    BATTLE_BOT_CHAT.TYPING_MAX_MS,
    Math.max(
        BATTLE_BOT_CHAT.TYPING_MIN_MS,
        BATTLE_BOT_CHAT.TYPING_BASE_MS +
        messageLength * BATTLE_BOT_CHAT.TYPING_PER_CHARACTER_MS
    )
);
```

## File: src/modules/battle/battle.controller.js
```javascript
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { BattleService } from "./battle.service.js";
import { BattleAnalyticsService } from "./battle.analytics.service.js";
export const BattleController = {
    analytics: asyncHandler(async (req, res) => res.json(
        new ApiResponse(200, await BattleAnalyticsService.getForUser(req.user._id), "Battle analytics loaded.")
    )),
    start: asyncHandler(async (req, res) => {
        const result = await BattleService.start({
            user: req.user,
            subjectCode: req.body.subject_code,
            chapter: req.body.chapter,
            requestId: req.body.request_id
        });
        return res.status(result.statusCode).json(
            new ApiResponse(result.statusCode, result.data, result.message)
        );
    }),
    cancelSearch: asyncHandler(async (req, res) => {
        const result = await BattleService.cancelSearch({
            user: req.user,
            requestId: req.body.request_id
        });
        return res.status(result.statusCode).json(
            new ApiResponse(result.statusCode, result.data, result.message)
        );
    })
};
```

## File: src/modules/battle/battle.jobs.js
```javascript
import { randomInt, randomUUID } from "node:crypto";
import { redis } from "../../config/redis.js";
import { mainQueue } from "../../queues/main.queue.js";
import { BATTLE_BOT_CHAT, BATTLE_JOBS, BATTLE_TTL_SECONDS } from "./battle.constants.js";
import { BATTLE_KEYS, CLAIM_BOT_CHAT_MILESTONE_SCRIPT, redisCall } from "./battle.redis.js";
const addBattleJob = (name, jobId, data, delay = 0) =>
    mainQueue.add(name, data, {
        jobId,
        delay,
        attempts: 3,
        backoff: { type: "exponential", delay: 1000 },
        removeOnComplete: true
    });
export const scheduleNextQuestion = (battleId, expectedIndex, delay = 0) =>
    addBattleJob(
        BATTLE_JOBS.NEXT_QUESTION,
        `battle-next-${battleId}-${expectedIndex + 1}`,
        { battleId, expectedIndex },
        delay
    );
export const scheduleRoundTimeout = (battleId, questionIndex, delay) =>
    addBattleJob(
        BATTLE_JOBS.ROUND_TIMEOUT,
        `battle-timeout-${battleId}-${questionIndex}`,
        { battleId, questionIndex },
        delay
    );
export const scheduleBotAnswer = (battleId, questionIndex, delay) =>
    addBattleJob(
        BATTLE_JOBS.BOT_SUBMIT_ANSWER,
        `battle-bot-answer-${battleId}-${questionIndex}`,
        { battleId, questionIndex },
        delay
    );
export const scheduleBotChatReply = (battleId, botUserId, humanUserId, message, delay) =>
    addBattleJob(
        BATTLE_JOBS.BOT_CHAT,
        `battle-bot-chat-${battleId}-${randomUUID()}`,
        { battleId, botUserId, humanUserId, message, proactive: false },
        delay
    );
export const scheduleBotProactiveChat = async (battleId, milestone, category, roundIndex) => {
    const chanceKey = category === "round_result" ? "round-result" : category;
    const chance = BATTLE_BOT_CHAT.PROACTIVE_CHANCES_PERCENT[chanceKey]
        ?? BATTLE_BOT_CHAT.PROACTIVE_CHANCES_PERCENT[milestone];
    if (chance === undefined) {
        throw new TypeError(`Unsupported bot-chat milestone: ${milestone}`);
    }
    const key = BATTLE_KEYS.botChatState(battleId);
    const claimed = await redisCall(
        CLAIM_BOT_CHAT_MILESTONE_SCRIPT,
        [key],
        [`milestone:${milestone}`, String(BATTLE_TTL_SECONDS.BATTLE_STATE)]
    );
    if (!claimed) return null;
    if (randomInt(0, 100) >= chance) return null;
    try {
        const delay = randomInt(
            BATTLE_BOT_CHAT.PROACTIVE_MIN_DELAY_MS,
            BATTLE_BOT_CHAT.PROACTIVE_MAX_DELAY_MS + 1
        );
        return await addBattleJob(
            BATTLE_JOBS.BOT_CHAT,
            `battle-bot-chat-${battleId}-${milestone}`,
            { battleId, milestone, category, roundIndex, proactive: true },
            delay
        );
    } catch (error) {
        await redis.srem(key, `milestone:${milestone}`);
        throw error;
    }
};
export const scheduleBotChatSend = (battleId, botUserId, humanUserId, text, delay, lockToken) =>
    addBattleJob(
        BATTLE_JOBS.BOT_CHAT_SEND,
        `battle-bot-chat-send-${battleId}-${randomUUID()}`,
        { battleId, botUserId, humanUserId, text, lockToken },
        delay
    );
export const scheduleBattleForfeit = (battleId, userId, socketId, delay) =>
    addBattleJob(
        BATTLE_JOBS.FORFEIT_BATTLE,
        `battle-forfeit-${battleId}-${userId}`,
        { battleId, forfeitedUserId: userId, expectedSocketId: socketId, isVoluntary: delay === 0 },
        delay
    );
export const scheduleBattleFinalization = (battleId) =>
    addBattleJob(
        BATTLE_JOBS.FINALIZE_BATTLE,
        `battle-finalize-${battleId}`,
        { battleId }
    );
```

## File: src/modules/battle/battle.matchmaking-cancel.js
```javascript
import { mainQueue } from "../../queues/main.queue.js";
import { AppLogger } from "../../utils/logger.js";
import { BATTLE_BOT_POOL_KEY, BATTLE_TTL_SECONDS } from "./battle.constants.js";
import { BATTLE_KEYS, CANCEL_MATCHMAKING_SCRIPT, redisCall } from "./battle.redis.js";
const removeJob = async (jobId) => {
    const job = await mainQueue.getJob(jobId);
    if (!job) return;
    const state = await job.getState();
    if (state === "delayed" || state === "waiting" || state === "waiting-children") {
        await job.remove();
    }
};
const removeJobs = async (jobIds, userId, requestId) => {
    await Promise.all(jobIds.filter(Boolean).map(async (jobId) => {
        try {
            await removeJob(jobId);
        } catch (error) {
            AppLogger.error("Could not remove a cancelled matchmaking job", error, {
                component: "battle-matchmaking",
                userId,
                requestId,
                jobId
            });
        }
    }));
};
export async function cancelMatchmaking(userId, requestId, retryStale = true) {
    const result = await redisCall(
        CANCEL_MATCHMAKING_SCRIPT,
        [
            BATTLE_KEYS.waiting(userId),
            BATTLE_KEYS.inBattle(userId),
            BATTLE_KEYS.noOpponentJob(userId),
            BATTLE_KEYS.matchupWithBotJob(userId),
            BATTLE_KEYS.cancelRequest(userId, requestId),
            BATTLE_KEYS.searchRequest(userId),
            BATTLE_KEYS.matchRequest(userId),
            BATTLE_KEYS.matchOpponent(userId),
            BATTLE_KEYS.matchIsBot(userId),
            BATTLE_BOT_POOL_KEY
        ],
        [userId, requestId, String(BATTLE_TTL_SECONDS.MATCHMAKING_CANCEL)]
    );
    const [status, ...details] = result;
    if (status === "MATCHED") {
        return { status, battleId: details[0] };
    }
    if (status === "MATCH_CANCELLED") {
        const [battleId, opponentId, opponentRequestId, isBot] = details;
        await removeJobs([`battle-next-${battleId}-0`], userId, requestId);
        return {
            status,
            battleId,
            opponentId,
            opponentRequestId,
            isBot: isBot === "1"
        };
    }
    if (status === "STALE") {
        const activeRequestId = details[0];
        if (
            retryStale &&
            activeRequestId &&
            activeRequestId !== requestId
        ) {
            return cancelMatchmaking(userId, activeRequestId, false);
        }
        return { status, activeRequestId };
    }
    if (status !== "CANCELLED" && status !== "IDLE") {
        throw new Error(`Unexpected matchmaking cancellation result: ${status}`);
    }
    await removeJobs(details, userId, requestId);
    return { status };
}
```

## File: src/modules/battle/battle.questions.js
```javascript
import { Mcq } from "../../models/mcq.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { BATTLE_ANSWER_KEYS, BATTLE_QUESTION_COUNT } from "./battle.constants.js";
export const getBattleQuestions = async (subjectCode, chapter) => {
    const questions = await Mcq.aggregate([
        {
            $match: {
                subject_code: subjectCode,
                chapter,
                // "verification.status": "verified", // TODO: Enable this once we have a verified questions collection
                options: { $size: 4 },
                answer: { $in: BATTLE_ANSWER_KEYS }
            }
        },
        { $sample: { size: BATTLE_QUESTION_COUNT } },
        {
            $project: {
                board: 1,
                college: 1,
                year: 1,
                question_number: 1,
                context: 1,
                question: 1,
                options: 1,
                sub_statements: 1,
                sub_question: 1,
                has_image: 1,
                image: 1,
                answer: 1
            }
        }
    ]);
    if (questions.length !== BATTLE_QUESTION_COUNT) {
        throw new ApiError(409, "Not enough verified questions are available for this battle.");
    }
    return questions;
};
export const sanitizeQuestion = (question) => ({
    id: question._id.toString(),
    question_number: question.question_number,
    context: question.context,
    question: question.question,
    options: question.options,
    sub_statements: question.sub_statements,
    sub_question: question.sub_question,
    has_image: question.has_image,
    image: question.image
});
```

## File: src/modules/battle/battle.redis.js
```javascript
import { redis } from "../../config/redis.js";
import { BATTLE_ANSWER_KEYS, BATTLE_BOT_POOL_KEY } from "./battle.constants.js";
const LUA_ANSWER_KEYS = BATTLE_ANSWER_KEYS.map((answer) => `'${answer}'`).join(", ");
const userKey = (kind, userId) => `battle:user:${userId}:${kind}`;
// 🚀 OPTIMIZATION: Shared Lua helper. The scripts below ALREADY decode the full
// battle state, so they can hand back the tiny routing metadata directly.
// This removes a full-state GET + JSON.parse from Node on every answer,
// every chat message and every disconnect. No new keys, no TTL/eviction risk.
const LUA_BATTLE_META = `
local function battleMeta(state)
    local players = state.players
    if type(players) ~= 'table' then players = {} end
    return cjson.encode({
        players = players,
        isBot = state.isBot == true,
        botuserid = state.botuserid or cjson.null,
        phase = state.phase,
        current_index = tonumber(state.current_index),
        total_questions = tonumber(state.total_questions),
        answered_count = tonumber(state.answered_count or 0),
        bot_can_proactively_chat = state.bot_can_proactively_chat == true
    })
end
`;
export const BATTLE_KEYS = Object.freeze({
    queue: (subjectCode, chapter) =>
        `battle:queue:${encodeURIComponent(subjectCode)}:${chapter}`,
    waiting: (userId) => userKey("waiting", userId),
    inBattle: (userId) => userKey("room", userId),
    searchRequest: (userId) => userKey("search-request", userId),
    cancelRequest: (userId, requestId) => `${userKey("cancel-request", userId)}:${requestId}`,
    matchRequest: (userId) => userKey("match-request", userId),
    matchOpponent: (userId) => userKey("match-opponent", userId),
    matchIsBot: (userId) => userKey("match-is-bot", userId),
    cancelledBattle: (battleId) => `battle:${battleId}:cancelled`,
    socket: (userId) => userKey("socket", userId),
    socketLock: (userId) => userKey("socket-lock", userId),
    socketGuard: (userId) => userKey("socket-guard", userId),
    profile: (userId) => userKey("profile", userId),
    noOpponentJob: (userId) => userKey("no-opponent-job", userId),
    matchupWithBotJob: (userId) => userKey("bot-match-job", userId),
    forfeitJob: (userId) => userKey("forfeit-job", userId),
    payload: (battleId) => `battle:${battleId}:payload`,
    nextQuestionJob: (battleId) => `battle:${battleId}:next-question-job`,
    roundTimeoutJob: (battleId) => `battle:${battleId}:round-timeout-job`,
    botAnswerJob: (battleId) => `battle:${battleId}:bot-answer-job`,
    botChatState: (battleId) => `battle:${battleId}:bot-chat-state`,
    botChatPending: (battleId) => `battle:${battleId}:bot-chat-pending`,
    botChatTurns: (battleId) => `battle:${battleId}:bot-chat-turns`,
    chat: (battleId) => `battle:${battleId}:chat`,
    chatRate: (battleId, userId) => `battle:${battleId}:chat-rate:${userId}`,
    chatMessage: (battleId, userId, clientMessageId) =>
        `battle:${battleId}:chat-message:${userId}:${clientMessageId}`,
    forfeitCount: (userId) => userKey("forfeit-count", userId),
    forfeitBlocked: (userId) => userKey("forfeit-blocked", userId)
});
export const MATCH_OR_QUEUE_SCRIPT = `
local userId = ARGV[1]
local battleId = ARGV[2]
local marker = ARGV[3]
local queueTtl = tonumber(ARGV[4])
local battleTtl = tonumber(ARGV[5])
local keyPrefix = ARGV[6]
local requestId = ARGV[8]
if redis.call('GET', KEYS[2]) then return {'CANCELLED'} end
local requesterSocket = redis.call('GET', keyPrefix .. userId .. ':socket')
local requesterLock = redis.call('GET', keyPrefix .. userId .. ':socket-lock')
local requesterProfile = redis.call('GET', keyPrefix .. userId .. ':profile')
local requesterProfileOk, requesterProfileData = pcall(cjson.decode, requesterProfile or '')
if not requesterSocket or requesterLock ~= requesterSocket then return {'OFFLINE'} end
if redis.call('GET', keyPrefix .. userId .. ':room') then return {'IN_BATTLE'} end
local existingMarker = redis.call('GET', keyPrefix .. userId .. ':waiting')
if existingMarker then
    if requestId ~= '' then redis.call('SET', KEYS[3], requestId, 'EX', queueTtl) end
    return {'WAITING', existingMarker}
end
if not requesterProfileOk or requesterProfileData._id ~= userId or
    type(requesterProfileData.username) ~= 'string' then
    return {'PROFILE_MISSING'}
end
while true do
    local candidates = redis.call('ZRANGE', KEYS[1], 0, 0)
    if #candidates == 0 then break end
    local candidate = candidates[1]
    if candidate == userId then
        redis.call('ZREM', KEYS[1], candidate)
    else
        local candidateWaiting = redis.call('GET', keyPrefix .. candidate .. ':waiting')
        local candidateSocket = redis.call('GET', keyPrefix .. candidate .. ':socket')
        local candidateLock = redis.call('GET', keyPrefix .. candidate .. ':socket-lock')
        local candidateRoom = redis.call('GET', keyPrefix .. candidate .. ':room')
        local candidateProfile = redis.call('GET', keyPrefix .. candidate .. ':profile')
        local candidateProfileOk, candidateProfileData = pcall(cjson.decode, candidateProfile or '')
        local candidateInThisQueue = candidateWaiting and
            string.sub(candidateWaiting, 1, string.len(KEYS[1]) + 1) == KEYS[1] .. '|'
        if candidateInThisQueue and
            candidateSocket and candidateLock == candidateSocket and not candidateRoom and
            candidateProfileOk and candidateProfileData._id == candidate and
            type(candidateProfileData.username) == 'string' then
            local candidateRequestId = redis.call('GET', keyPrefix .. candidate .. ':search-request') or ''
            redis.call('ZREM', KEYS[1], candidate)
            redis.call('DEL', keyPrefix .. candidate .. ':waiting', keyPrefix .. candidate .. ':search-request')
            redis.call('SET', keyPrefix .. userId .. ':room', battleId, 'EX', battleTtl)
            redis.call('SET', keyPrefix .. candidate .. ':room', battleId, 'EX', battleTtl)
            redis.call('SET', keyPrefix .. userId .. ':match-request', requestId, 'EX', queueTtl)
            redis.call('SET', keyPrefix .. candidate .. ':match-request', candidateRequestId, 'EX', queueTtl)
            redis.call('SET', keyPrefix .. userId .. ':match-opponent', candidate, 'EX', queueTtl)
            redis.call('SET', keyPrefix .. candidate .. ':match-opponent', userId, 'EX', queueTtl)
            redis.call('SET', keyPrefix .. userId .. ':match-is-bot', '0', 'EX', queueTtl)
            redis.call('SET', keyPrefix .. candidate .. ':match-is-bot', '0', 'EX', queueTtl)
            local noOpponentJob = redis.call('GET', keyPrefix .. candidate .. ':no-opponent-job')
            local botJob = redis.call('GET', keyPrefix .. candidate .. ':bot-match-job')
            redis.call('DEL', keyPrefix .. candidate .. ':no-opponent-job')
            redis.call('DEL', keyPrefix .. candidate .. ':bot-match-job')
            return {'MATCH', battleId, candidate, candidateSocket, noOpponentJob or '', botJob or '', requesterProfile, candidateProfile, requestId, candidateRequestId}
        else
            redis.call('ZREM', KEYS[1], candidate)
            if not candidateWaiting or candidateInThisQueue then
                redis.call('DEL', keyPrefix .. candidate .. ':waiting', keyPrefix .. candidate .. ':search-request')
            end
        end
    end
end
redis.call('SET', keyPrefix .. userId .. ':waiting', marker, 'EX', queueTtl)
if requestId ~= '' then redis.call('SET', KEYS[3], requestId, 'EX', queueTtl) end
redis.call('ZADD', KEYS[1], tonumber(ARGV[7]), userId)
redis.call('EXPIRE', KEYS[1], queueTtl)
return {'QUEUED', marker}
`;
export const CLAIM_WAITING_REQUEST_SCRIPT = `
if redis.call('GET', KEYS[2]) then return {'CANCELLED'} end
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return {'STALE'} end
redis.call('SET', KEYS[3], ARGV[2], 'EX', ARGV[3])
return {'CLAIMED'}
`;
export const ACTIVATE_MATCH_SCRIPT = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] or
    redis.call('GET', KEYS[2]) ~= ARGV[1] or
    redis.call('GET', KEYS[3]) then return 0 end
redis.call('EXPIRE', KEYS[1], ARGV[2])
redis.call('EXPIRE', KEYS[2], ARGV[2])
return 1
`;
export const CLAIM_FRIEND_MATCH_SCRIPT = `
if redis.call('GET', KEYS[1]) or redis.call('GET', KEYS[2]) then return 0 end
redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2])
redis.call('SET', KEYS[2], ARGV[1], 'EX', ARGV[2])
return 1
`;
export const ROLLBACK_MATCH_SCRIPT = `
for i = 2, #KEYS do
    if redis.call('GET', KEYS[i]) == ARGV[1] then redis.call('DEL', KEYS[i]) end
end
redis.call('DEL', KEYS[1])
return 1
`;
export const RELEASE_MATCH_SCRIPT = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
redis.call('DEL', KEYS[1])
if redis.call('GET', KEYS[2]) == ARGV[1] then redis.call('DEL', KEYS[2]) end
if not redis.call('GET', KEYS[3]) then redis.call('DEL', KEYS[4]) end
return 1
`;
export const CLAIM_SOCKET_SCRIPT = `
local current = redis.call('GET', KEYS[1])
if ARGV[1] == '' then
    if current then return 0 end
elseif current ~= ARGV[1] then
    return 0
end
redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[4])
redis.call('SET', KEYS[2], ARGV[2], 'EX', ARGV[5])
redis.call('SET', KEYS[3], ARGV[3], 'EX', ARGV[5])
return 1
`;
export const REFRESH_SOCKET_SCRIPT = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
redis.call('EXPIRE', KEYS[1], ARGV[2])
if redis.call('GET', KEYS[2]) == ARGV[1] then redis.call('EXPIRE', KEYS[2], ARGV[3]) end
redis.call('EXPIRE', KEYS[3], ARGV[3])
return 1
`;
export const RELEASE_SOCKET_SCRIPT = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
if redis.call('GET', KEYS[2]) == ARGV[1] then redis.call('DEL', KEYS[2]) end
if not redis.call('GET', KEYS[3]) then
    redis.call('DEL', KEYS[1], KEYS[4])
end
return 1
`;
export const STORE_JOB_ID_SCRIPT = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[2], ARGV[2], 'EX', ARGV[3])
return 1
`;
export const FINISH_NO_OPPONENT_SCRIPT = `
if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
if string.sub(ARGV[1], 1, string.len(KEYS[3]) + 1) ~= KEYS[3] .. '|' then return 0 end
redis.call('DEL', KEYS[1], KEYS[2])
redis.call('ZREM', KEYS[3], ARGV[2])
return 1
`;
// 🚀 OPTIMIZATION: Returns routing metadata as a 6th element on OK/DUPLICATE.
// Battle state schema is UNCHANGED, so scoring, finalization and BattleHistory
// persistence keep reading exactly the same document as before.
export const SUBMIT_BATTLE_ANSWER_SCRIPT = `
${LUA_BATTLE_META}
local raw = redis.call('GET', KEYS[1])
if not raw then return {'MISSING'} end
local ok, state = pcall(cjson.decode, raw)
if not ok or type(state) ~= 'table' then return {'CORRUPT'} end
local userId = ARGV[1]
local questionIndex = tonumber(ARGV[2])
local answer = ARGV[3]
local timeout = tonumber(ARGV[4])
local questionTtl = ARGV[5]
local redisTime = redis.call('TIME')
local now = tonumber(redisTime[1]) * 1000 + math.floor(tonumber(redisTime[2]) / 1000)
if state.phase ~= 'active' then return {'NOT_ACTIVE'} end
if tonumber(state.current_index) ~= questionIndex then return {'STALE'} end
local playerFound = false
for _, playerId in ipairs(state.players or {}) do
    if playerId == userId then playerFound = true end
end
if not playerFound then return {'NOT_PLAYER'} end
local question = state.questions[questionIndex + 1]
if not question or type(question.options) ~= 'table' then return {'BAD_QUESTION'} end
local answerKeys = {${LUA_ANSWER_KEYS}}
local validAnswer = false
for optionIndex = 1, math.min(#question.options, #answerKeys) do
    if answer == answerKeys[optionIndex] then validAnswer = true end
end
if not validAnswer then return {'BAD_ANSWER'} end
local indexKey = tostring(questionIndex)
local answers = state.players_answers[userId]
if answers[indexKey] ~= nil then
    local previousAnswer = answers[indexKey]
    local previousCorrect = previousAnswer == question.answer
    return {'DUPLICATE', tostring(state.answered_count or 0), tostring(#state.players), previousCorrect and '1' or '0', question.answer, battleMeta(state)}
end
local elapsed = math.max(0, (now - tonumber(state.round_started_at)) / 1000)
if elapsed > timeout then return {'TIME_EXPIRED'} end
local duration = math.min(timeout, elapsed)
duration = math.floor(duration * 100) / 100
answers[indexKey] = answer
state.players_answered_durations[userId][indexKey] = duration
state.players_last_answered_at[userId] = now
local correct = answer == question.answer
if correct then state.scores[userId] = tonumber(state.scores[userId] or 0) + 1 end
state.answered_count = tonumber(state.answered_count or 0) + 1
redis.call('SET', KEYS[1], cjson.encode(state), 'EX', questionTtl)
return {'OK', tostring(state.answered_count), tostring(#state.players), correct and '1' or '0', question.answer, battleMeta(state)}
`;
// 🚀 OPTIMIZATION: Lightweight metadata reader. Transfers ~200 bytes instead of
// the whole payload (questions, options, images, answer maps) when the caller
// only needs the player list / bot routing flags.
// ARGV[1] = question index as a string, or '' to skip the question projection.
export const BATTLE_META_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'MISSING'} end
local ok, state = pcall(cjson.decode, raw)
if not ok or type(state) ~= 'table' or type(state.players) ~= 'table' then
    return {'CORRUPT'}
end
local meta = {
    players = state.players,
    isBot = state.isBot == true,
    botuserid = state.botuserid or cjson.null,
    phase = state.phase,
    current_index = tonumber(state.current_index),
    total_questions = tonumber(state.total_questions),
    answered_count = tonumber(state.answered_count or 0),
    bot_can_proactively_chat = state.bot_can_proactively_chat == true
}
if ARGV[1] ~= '' then
    local index = tonumber(ARGV[1])
    local questions = state.questions
    if type(questions) ~= 'table' then questions = {} end
    local question = questions[index + 1]
    if type(question) == 'table' and type(question.options) == 'table' then
        meta.question = { answer = question.answer, options_count = #question.options }
    else
        meta.question = cjson.null
    end
    local plan = state.bot_correct_question_indexes
    if type(plan) ~= 'table' then plan = {} end
    local correct = false
    for _, value in ipairs(plan) do
        if tonumber(value) == index then correct = true end
    end
    meta.bot_answer_correctly = correct
end
return {'OK', cjson.encode(meta)}
`;
export const TIMEOUT_BATTLE_ROUND_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'MISSING'} end
local ok, state = pcall(cjson.decode, raw)
if not ok or type(state) ~= 'table' then return {'CORRUPT'} end
local index = tonumber(ARGV[1])
if state.phase ~= 'active' or tonumber(state.current_index) ~= index then return {'STALE'} end
if tonumber(state.answered_count or 0) >= #state.players then return {'RESOLVED'} end
local timeout = tonumber(ARGV[2])
local ttl = ARGV[3]
local redisTime = redis.call('TIME')
local now = tonumber(redisTime[1]) * 1000 + math.floor(tonumber(redisTime[2]) / 1000)
local missing = {}
local indexKey = tostring(index)
for _, userId in ipairs(state.players) do
    if state.players_answers[userId][indexKey] == nil then
        state.players_answers[userId][indexKey] = cjson.null
        state.players_answered_durations[userId][indexKey] = timeout
        state.players_last_answered_at[userId] = now
        state.answered_count = tonumber(state.answered_count or 0) + 1
        table.insert(missing, userId)
    end
end
state.round_timed_out = true
redis.call('SET', KEYS[1], cjson.encode(state), 'EX', ttl)
return {'OK', cjson.encode(missing), tostring(state.answered_count)}
`;
export const ADVANCE_BATTLE_ROUND_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'MISSING'} end
local ok, state = pcall(cjson.decode, raw)
if not ok or type(state) ~= 'table' then return {'CORRUPT'} end
local expected = tonumber(ARGV[1])
local ttl = ARGV[2]
local timeout = tonumber(ARGV[3])
local redisTime = redis.call('TIME')
local now = tonumber(redisTime[1]) * 1000 + math.floor(tonumber(redisTime[2]) / 1000)
local current = tonumber(state.current_index)
local target = expected + 1
if current == target and (state.phase == 'active' or state.phase == 'finalizing') then
    local remaining = timeout * 1000
    if type(state.round_started_at) == 'number' then
        remaining = math.max(0, timeout * 1000 - (now - state.round_started_at))
    end
    return {state.phase == 'finalizing' and 'DONE' or 'REPLAY', cjson.encode(state), tostring(remaining)}
end
if current ~= expected then return {'STALE'} end
if state.phase ~= 'starting' and state.phase ~= 'active' then return {'NOT_ACTIVE'} end
if expected >= 0 and
    tonumber(state.answered_count or 0) < #state.players and
    not state.round_timed_out then return {'WAITING'} end
if target >= tonumber(state.total_questions) then
    state.current_index = target
    state.phase = 'finalizing'
    redis.call('SET', KEYS[1], cjson.encode(state), 'EX', ttl)
    return {'DONE', cjson.encode(state)}
end
state.current_index = target
state.phase = 'active'
state.answered_count = 0
state.round_started_at = now
state.round_timed_out = false
for _, userId in ipairs(state.players) do
    state.players_last_answered_at[userId] = now
end
redis.call('SET', KEYS[1], cjson.encode(state), 'EX', ttl)
return {'OK', cjson.encode(state)}
`;
export const FORFEIT_BATTLE_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'MISSING'} end
local ok, state = pcall(cjson.decode, raw)
if not ok or type(state) ~= 'table' then return {'CORRUPT'} end
if state.phase == 'finalizing' or state.phase == 'finalized' then return {'DONE'} end
if state.phase ~= 'active' and state.phase ~= 'starting' then return {'NOT_ACTIVE'} end
local forfeitedUserId = ARGV[1]
local isVoluntary = ARGV[3] == '1'
if not isVoluntary then
    local currentSocket = redis.call('GET', KEYS[2])
    local currentLock = redis.call('GET', KEYS[3])
    if currentSocket or currentLock ~= ARGV[2] then return {'RECONNECTED'} end
end
local found = false
for _, userId in ipairs(state.players) do
    if userId == forfeitedUserId then found = true end
end
if not found then return {'NOT_PLAYER'} end
local forfeits = redis.call('INCR', KEYS[4])
if forfeits == 1 then redis.call('EXPIRE', KEYS[4], ARGV[5]) end
if forfeits >= tonumber(ARGV[6]) then
    redis.call('SET', KEYS[5], '1', 'EX', ARGV[7])
end
state.phase = 'finalizing'
state.isForfeit = true
state.forfeitedUserId = forfeitedUserId
redis.call('SET', KEYS[1], cjson.encode(state), 'EX', ARGV[4])
return {'OK', cjson.encode(state)}
`;
export const FINALIZE_BATTLE_CLEANUP_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'MISSING'} end
local ok, state = pcall(cjson.decode, raw)
if not ok or type(state) ~= 'table' or type(state.players) ~= 'table' then
    return {'CORRUPT'}
end
if state.phase ~= 'finalizing' and state.phase ~= 'finalized' then
    return {'NOT_FINALIZING'}
end
local playerCount = #state.players
if playerCount < 1 or #KEYS ~= 6 + (playerCount * 2) then
    return {'CORRUPT'}
end
local botId = state.botuserid or ''
for i = 1, playerCount do
    local roomKey = KEYS[i + 1]
    if redis.call('GET', roomKey) == ARGV[1] then
        redis.call('DEL', roomKey)
    end
end
local forfeitKeysStart = playerCount + 2
for i = 1, playerCount do
    local forfeitKey = KEYS[forfeitKeysStart + i - 1]
    local reference = redis.call('GET', forfeitKey)
    if reference and string.sub(reference, 1, string.len(ARGV[3])) == ARGV[3] then
        redis.call('DEL', forfeitKey)
    end
end
local botPoolKey = KEYS[(playerCount * 2) + 2]
if state.isBot and botId ~= '' then redis.call('SADD', botPoolKey, botId) end
for i = 1, 4 do
    redis.call('DEL', KEYS[(playerCount * 2) + 2 + i])
end
state.phase = 'finalized'
redis.call('SET', KEYS[1], cjson.encode(state), 'EX', ARGV[2])
redis.call('SREM', 'battle:active:ids', ARGV[1])
return {'OK', botId}
`;
export const CLAIM_BOT_CHAT_MILESTONE_SCRIPT = `
if redis.call('SISMEMBER', KEYS[1], ARGV[1]) == 1 then return 0 end
redis.call('SADD', KEYS[1], ARGV[1])
redis.call('EXPIRE', KEYS[1], ARGV[2])
return 1
`;
export const COUNT_BOT_CHAT_TURN_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'MISSING'} end
local ok, state = pcall(cjson.decode, raw)
if not ok or type(state) ~= 'table' or type(state.players) ~= 'table' then
    return {'CORRUPT'}
end
if state.phase ~= 'active' or state.isBot ~= true or state.botuserid ~= ARGV[1] then
    return {'NOT_ACTIVE'}
end
local playerFound = false
for _, playerId in ipairs(state.players or {}) do
    if playerId == ARGV[2] then playerFound = true end
end
if not playerFound then return {'NOT_PLAYER'} end
local turns = redis.call('INCR', KEYS[2])
redis.call('EXPIRE', KEYS[2], ARGV[3])
return {'OK', tostring(turns)}
`;
export const RESERVE_BOT_CHAT_PHRASE_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'MISSING'} end
local ok, state = pcall(cjson.decode, raw)
if not ok or type(state) ~= 'table' then return {'CORRUPT'} end
if state.phase ~= 'active' or state.isBot ~= true or state.botuserid ~= ARGV[1] then
    return {'NOT_ACTIVE'}
end
local count = #ARGV - 2
if count < 1 then return {'EXHAUSTED'} end
local time = redis.call('TIME')
local start = (tonumber(time[2]) % count) + 1
for offset = 0, count - 1 do
    local index = ((start + offset - 1) % count) + 1
    local phraseId = ARGV[index + 2]
    if redis.call('SISMEMBER', KEYS[2], 'phrase:' .. phraseId) == 0 then
        redis.call('SADD', KEYS[2], 'phrase:' .. phraseId)
        redis.call('EXPIRE', KEYS[2], ARGV[2])
        return {'OK', phraseId}
    end
end
return {'EXHAUSTED'}
`;
export const APPEND_BOT_CHAT_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return {'MISSING'} end
local ok, state = pcall(cjson.decode, raw)
if not ok or type(state) ~= 'table' then return {'CORRUPT'} end
if state.phase ~= 'active' or state.isBot ~= true or state.botuserid ~= ARGV[1] then
    return {'NOT_ACTIVE'}
end
local player = false
for _, playerId in ipairs(state.players or {}) do
    if playerId == ARGV[1] then player = true end
end
if not player then return {'NOT_PLAYER'} end
local profile = state.player_profiles and state.player_profiles[ARGV[1]] or {}
local time = redis.call('TIME')
local timestamp = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
local message = cjson.encode({
    userId = ARGV[1],
    username = profile.username or '',
    avatar_url = profile.avatar_url or '',
    text = ARGV[2],
    createdAt = timestamp
})
redis.call('RPUSH', KEYS[2], message)
redis.call('LTRIM', KEYS[2], -tonumber(ARGV[3]), -1)
redis.call('EXPIRE', KEYS[2], ARGV[4])
return {'OK', message}
`;
// 🚀 OPTIMIZATION: Returns routing metadata as a 3rd element on OK, so the chat
// socket handler no longer needs a second full-state GET + JSON.parse.
export const BATTLE_CHAT_SCRIPT = `
${LUA_BATTLE_META}
local raw = redis.call('GET', KEYS[1])
if not raw then return {'MISSING'} end
local ok, state = pcall(cjson.decode, raw)
if not ok or type(state) ~= 'table' then return {'CORRUPT'} end
if state.phase ~= 'active' then return {'NOT_ACTIVE'} end
local userId = ARGV[1]
local player = false
for _, playerId in ipairs(state.players or {}) do
    if playerId == userId then player = true end
end
if not player or redis.call('GET', KEYS[4]) ~= ARGV[2] then return {'NOT_PLAYER'} end
local clientMessageId = ARGV[10]
if clientMessageId ~= '' then
    local existing = redis.call('GET', KEYS[5])
    if existing then return {'DUPLICATE', existing} end
end
local count = redis.call('INCR', KEYS[3])
if count == 1 then redis.call('EXPIRE', KEYS[3], ARGV[3]) end
if count > tonumber(ARGV[4]) then return {'RATE_LIMIT', tostring(redis.call('TTL', KEYS[3]))} end
local time = redis.call('TIME')
local timestamp = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
local message = cjson.encode({
   _id = clientMessageId,
    userId = userId,
    username = ARGV[5],
    avatar_url = ARGV[6],
    text = ARGV[7],
    createdAt = timestamp
})
redis.call('RPUSH', KEYS[2], message)
redis.call('LTRIM', KEYS[2], -tonumber(ARGV[8]), -1)
redis.call('EXPIRE', KEYS[2], ARGV[9])
if clientMessageId ~= '' then
    redis.call('SET', KEYS[5], message, 'EX', ARGV[9])
end
return {'OK', message, battleMeta(state)}
`;
export const MATCH_WITH_BOT_SCRIPT = `
local marker = redis.call('GET', KEYS[1])
if marker ~= ARGV[1] then return {'STALE'} end
local userId = ARGV[2]
local battleId = ARGV[3]
local keyPrefix = ARGV[4]
local socketId = redis.call('GET', keyPrefix .. userId .. ':socket')
local socketLock = redis.call('GET', keyPrefix .. userId .. ':socket-lock')
local profile = redis.call('GET', keyPrefix .. userId .. ':profile')
if not socketId or socketLock ~= socketId or not profile then
    local delimiter = string.find(marker, '|', 1, true)
    if delimiter then redis.call('ZREM', string.sub(marker, 1, delimiter - 1), userId) end
    redis.call('DEL', KEYS[1], KEYS[2])
    return {'OFFLINE'}
end
local profileOk, profileData = pcall(cjson.decode, profile)
if not profileOk or profileData._id ~= userId then return {'PROFILE_MISSING'} end
if redis.call('GET', keyPrefix .. userId .. ':room') then return {'IN_BATTLE'} end
local botId
local availableBots = redis.call('SCARD', KEYS[3])
for attempt = 1, availableBots do
    botId = redis.call('SPOP', KEYS[3])
    if not botId then break end
    if botId ~= userId and
        not redis.call('GET', keyPrefix .. botId .. ':room') and
        not redis.call('GET', keyPrefix .. botId .. ':socket') then break end
    botId = nil
end
if not botId then
    local delimiter = string.find(marker, '|', 1, true)
    if delimiter then redis.call('ZREM', string.sub(marker, 1, delimiter - 1), userId) end
    redis.call('DEL', KEYS[1], KEYS[2], keyPrefix .. userId .. ':search-request')
    return {'NO_BOT'}
end
local ttl = ARGV[5]
local requestId = redis.call('GET', keyPrefix .. userId .. ':search-request') or ''
redis.call('SET', keyPrefix .. userId .. ':room', battleId, 'EX', ttl)
redis.call('SET', keyPrefix .. botId .. ':room', battleId, 'EX', ttl)
redis.call('SET', keyPrefix .. userId .. ':match-request', requestId, 'EX', ttl)
redis.call('SET', keyPrefix .. botId .. ':match-request', requestId, 'EX', ttl)
redis.call('SET', keyPrefix .. userId .. ':match-opponent', botId, 'EX', ttl)
redis.call('SET', keyPrefix .. botId .. ':match-opponent', userId, 'EX', ttl)
redis.call('SET', keyPrefix .. userId .. ':match-is-bot', '1', 'EX', ttl)
redis.call('SET', keyPrefix .. botId .. ':match-is-bot', '1', 'EX', ttl)
local delimiter = string.find(marker, '|', 1, true)
if delimiter then redis.call('ZREM', string.sub(marker, 1, delimiter - 1), userId) end
redis.call('DEL', KEYS[1], KEYS[2], keyPrefix .. userId .. ':search-request')
return {'MATCH', botId, socketId, profile, requestId}
`;
export const ROLLBACK_BOT_MATCH_SCRIPT = `
for i = 1, 2 do
    if redis.call('GET', KEYS[i]) == ARGV[1] then redis.call('DEL', KEYS[i]) end
end
redis.call('SADD', KEYS[3], ARGV[2])
return 1
`;
export const RESTORE_BOT_MATCH_SCRIPT = `
if redis.call('GET', KEYS[7]) then
    for i = 1, 2 do
        if redis.call('GET', KEYS[i]) == ARGV[1] then redis.call('DEL', KEYS[i]) end
    end
    redis.call('SADD', KEYS[3], ARGV[2])
    return {'CANCELLED'}
end
for i = 1, 2 do
    if redis.call('GET', KEYS[i]) == ARGV[1] then redis.call('DEL', KEYS[i]) end
end
redis.call('SADD', KEYS[3], ARGV[2])
redis.call('SET', KEYS[4], ARGV[3], 'EX', ARGV[4])
redis.call('ZADD', KEYS[5], tonumber(ARGV[5]), ARGV[6])
redis.call('EXPIRE', KEYS[5], ARGV[4])
redis.call('SET', KEYS[6], ARGV[7], 'EX', ARGV[8])
redis.call('SET', KEYS[8], ARGV[9], 'EX', ARGV[4])
return {'RESTORED'}
`;
export const CLEAN_WAITING_SCRIPT = `
local marker = redis.call('GET', KEYS[1])
local expectedMarker = ARGV[2]
local expectedJobId = ARGV[3]
if marker and expectedMarker ~= '' and marker ~= expectedMarker then return 0 end
if not marker then
    if expectedJobId ~= '' and redis.call('GET', KEYS[2]) == expectedJobId then
        redis.call('DEL', KEYS[2])
    end
    return 0
end
local delimiter = string.find(marker, '|', 1, true)
if not delimiter then
    redis.call('DEL', KEYS[1])
    if expectedJobId == '' or redis.call('GET', KEYS[2]) == expectedJobId then
        redis.call('DEL', KEYS[2])
    end
    return 1
end
local queue = string.sub(marker, 1, delimiter - 1)
redis.call('DEL', KEYS[1])
if expectedJobId == '' or redis.call('GET', KEYS[2]) == expectedJobId then
    redis.call('DEL', KEYS[2])
end
redis.call('ZREM', queue, ARGV[1])
return 1
`;
export const CANCEL_MATCHMAKING_SCRIPT = `
local battleId = redis.call('GET', KEYS[2])
local requestId = ARGV[2]
local currentRequestId = redis.call('GET', KEYS[6])
if battleId then
    local matchedRequestId = redis.call('GET', KEYS[7])
    if matchedRequestId ~= requestId then return {'MATCHED', battleId} end
    local payloadKey = 'battle:' .. battleId .. ':payload'
    local raw = redis.call('GET', payloadKey)
    if raw then
        local ok, state = pcall(cjson.decode, raw)
        if not ok or type(state) ~= 'table' then return {'CORRUPT', battleId} end
        if state.phase ~= 'starting' then return {'MATCHED', battleId} end
    end
    local opponentId = redis.call('GET', KEYS[8])
    if not opponentId then return {'CORRUPT', battleId} end
    local opponentRequestId = redis.call('GET', 'battle:user:' .. opponentId .. ':match-request') or ''
    local isBot = redis.call('GET', KEYS[9]) == '1'
    local botId = isBot and opponentId or ''
    redis.call('SET', KEYS[5], '1', 'EX', ARGV[3])
    redis.call('SET', 'battle:' .. battleId .. ':cancelled', requestId, 'EX', ARGV[3])
    if redis.call('GET', KEYS[2]) == battleId then redis.call('DEL', KEYS[2]) end
    if redis.call('GET', 'battle:user:' .. opponentId .. ':room') == battleId then
        redis.call('DEL', 'battle:user:' .. opponentId .. ':room')
    end
    redis.call('DEL',
        KEYS[7], KEYS[8], KEYS[9], KEYS[6],
        'battle:user:' .. opponentId .. ':match-request',
        'battle:user:' .. opponentId .. ':match-opponent',
        'battle:user:' .. opponentId .. ':match-is-bot',
        'battle:user:' .. opponentId .. ':search-request'
    )
    redis.call('DEL', payloadKey)
    redis.call('SREM', 'battle:active:ids', battleId)
    if isBot then redis.call('SADD', KEYS[10], botId) end
    return {'MATCH_CANCELLED', battleId, opponentId, opponentRequestId, isBot and '1' or '0'}
end
if currentRequestId and currentRequestId ~= requestId then
    return {'STALE', currentRequestId}
end
local marker = redis.call('GET', KEYS[1])
local botJobId = redis.call('GET', KEYS[4]) or ''
local noOpponentJobId = redis.call('GET', KEYS[3]) or ''
local queue
if marker then
    local delimiter = string.find(marker, '|', 1, true)
    if not delimiter or delimiter == 1 then return {'INVALID_MARKER'} end
    queue = string.sub(marker, 1, delimiter - 1)
end
redis.call('SET', KEYS[5], '1', 'EX', ARGV[3])
if not marker then
    redis.call('DEL', KEYS[3], KEYS[4], KEYS[6])
    return {'IDLE', botJobId, noOpponentJobId}
end
redis.call('ZREM', queue, ARGV[1])
redis.call('DEL', KEYS[1], KEYS[3], KEYS[4], KEYS[6])
return {'CANCELLED', botJobId, noOpponentJobId}
`;
export const redisCall = async (script, keys, args) =>
    redis.eval(script, keys.length, ...keys, ...args);
```

## File: src/modules/battle/battle.retention.js
```javascript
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
```

## File: src/modules/battle/battle.rounds.js
```javascript
import { AppLogger } from "../../utils/logger.js";
import { BATTLE_EVENTS, BATTLE_TTL_SECONDS } from "./battle.constants.js";
import { scheduleNextQuestion } from "./battle.jobs.js";
import { recordBattleAnswer } from "./battle.answers.js";
import { getBattleNamespace } from "../../socket/index.js";
export const submitBattleAnswer = async (submission) => {
    const result = await recordBattleAnswer(submission);
    const { battleId, userId, questionIndex } = submission;
    if (!result.duplicate && result.answeredCount === result.playerCount) {
        try {
            await scheduleNextQuestion(
                battleId,
                questionIndex,
                BATTLE_TTL_SECONDS.ROUND_TURN_DELAY * 1000
            );
        } catch (error) {
            AppLogger.error("Could not schedule next battle question; round timeout will recover", error, {
                component: "battle-rounds",
                battleId,
                questionIndex
            });
        }
    }
    // 🚀 OPTIMIZATION: Removed the redundant redis.get(payload) + JSON.parse.
    // We only ever needed `state.players` here, and the answer script now
    // returns it atomically alongside the write.
    const players = Array.isArray(result.meta?.players) ? result.meta.players : null;
    if (players) {
        try {
            const namespace = getBattleNamespace();
            for (const playerId of players) {
                namespace.to(playerId).emit(BATTLE_EVENTS.PLAYER_ANSWERED, {
                    userId,
                    question_index: questionIndex,
                    ...(playerId !== userId ? { correct: result.correct } : {})
                });
            }
        } catch (error) {
            AppLogger.error("Answer was recorded but its acknowledgement event failed", error, {
                component: "battle-rounds",
                battleId,
                userId,
                questionIndex
            });
        }
    }
    // 🐛 BUG FIX: correctAnswer + duplicate were always undefined/false in the
    // socket ack because this function never forwarded them.
    return {
        accepted: true,
        correct: result.correct,
        correctAnswer: result.correctAnswer,
        duplicate: result.duplicate === true
    };
};
```

## File: src/modules/battle/battle.routes.js
```javascript
import { Router } from "express";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { BattleController } from "./battle.controller.js";
import { BattleValidator } from "./battle.validator.js";
export const battleRouter = Router();
battleRouter.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});
battleRouter.get("/analytics", authenticateUser, BattleController.analytics);
battleRouter.post(
    "/start",
    authenticateUser,
    validate(BattleValidator.startSchema),
    BattleController.start
);
battleRouter.post(
    "/cancel-search",
    authenticateUser,
    validate(BattleValidator.cancelSearchSchema),
    BattleController.cancelSearch
);
```

## File: src/modules/battle/battle.scoring.js
```javascript
import { BATTLE_TTL_SECONDS } from "./battle.constants.js";
import { calculateBattlePoints } from "../../utils/calculateBattlePoints.js";
export const calculateBattleResult = (state, forcedWinnerId = null) => {
    const [firstPlayer, secondPlayer] = state.players;
    const rawScores = state.scores;
    const winner = forcedWinnerId
        || (rawScores[firstPlayer] === rawScores[secondPlayer]
            ? "DRAW"
            : rawScores[firstPlayer] > rawScores[secondPlayer] ? firstPlayer : secondPlayer);
    const result = {};
    for (const userId of state.players) {
        const answers = state.players_answers[userId] || {};
        const durations = state.players_answered_durations[userId] || {};
        let correctAnswers = 0;
        let wrongAnswers = 0;
        let timedOutAnswers = 0;
        let answeredQuestions = 0;
        let fastestAnswer = null;
        let answerTimeUsed = 0;
        let timeUsed = 0;
        let completedRounds = 0;
        for (let index = 0; index < state.total_questions; index += 1) {
            const answer = answers[index];
            if (answer === undefined) continue;
            completedRounds += 1;
            if (answer === null) {
                wrongAnswers += 1;
                timedOutAnswers += 1;
            } else {
                answeredQuestions += 1;
                if (answer === state.questions[index].answer) correctAnswers += 1;
                else wrongAnswers += 1;
            }
            const duration = Number(durations[index]);
            if (Number.isFinite(duration)) {
                timeUsed += duration;
                if (answer !== null) fastestAnswer = fastestAnswer === null
                    ? duration
                    : Math.min(fastestAnswer, duration);
                if (answer !== null) answerTimeUsed += duration;
            }
        }
        const outcome = winner === "DRAW"
            ? "draw"
            : winner === userId ? "win" : "loss";
        const totalTime = completedRounds * BATTLE_ROUND_TIMEOUT_SECONDS;
        const timeLeft = Math.max(0, totalTime - timeUsed);
        const accuracy = answeredQuestions
            ? Math.round((correctAnswers / answeredQuestions) * 10000) / 100
            : 0;
        result[userId] = {
            correctAnswers,
            wrongAnswers,
            timedOutAnswers,
            answeredQuestions,
            totalQuestions: state.total_questions,
            accuracy,
            completionRate: state.total_questions
                ? Math.round((completedRounds / state.total_questions) * 10000) / 100
                : 0,
            averageAnswerTime: answeredQuestions
                ? Math.round((answerTimeUsed / answeredQuestions) * 100) / 100
                : 0,
            fastestAnswerTime: fastestAnswer === null
                ? null
                : Math.round(fastestAnswer * 100) / 100,
            timeLeft: Math.round(timeLeft * 100) / 100,
            timeUsed: Math.round(timeUsed * 100) / 100,
            answerTimeUsed: Math.round(answerTimeUsed * 100) / 100,
            matchPoints: calculateBattlePoints(
                outcome,
                correctAnswers,
                wrongAnswers,
                timeUsed,
                totalTime
            ),
            outcome
        };
    }
    return {
        winner,
        scores: rawScores,
        playerResults: result
    };
};
const BATTLE_ROUND_TIMEOUT_SECONDS = BATTLE_TTL_SECONDS.ROUND_TIMEOUT;
```

## File: src/modules/battle/battle.validator.js
```javascript
import { z } from "zod";
import { BATTLE_ANSWER_KEYS, BATTLE_CHAT, BATTLE_QUESTION_COUNT } from "./battle.constants.js";
const subjectCode = z.string().trim().min(1).max(32);
const matchmakingRequestId = z.string().regex(/^[A-Za-z0-9_-]{8,96}$/);
const answerKey = z.enum(BATTLE_ANSWER_KEYS);
const chatMessage = z.string().trim().min(1).max(BATTLE_CHAT.MAX_MESSAGE_LENGTH);
export const cancelSearchPayloadSchema = z.object({
    request_id: matchmakingRequestId
});
export const BattleValidator = {
    startSchema: z.object({
        body: z.object({
            subject_code: subjectCode,
            chapter: z.number().int().positive(),
            request_id: matchmakingRequestId.optional()
        })
    }),
    cancelSearchSchema: z.object({
        body: cancelSearchPayloadSchema
    }),
    submitAnswerSchema: z.object({
        question_index: z.number().int().min(0).max(BATTLE_QUESTION_COUNT - 1),
        answer: answerKey
    }),
    chatMessageSchema: z.object({
        message: chatMessage,
        client_message_id: z.string().trim().min(8).max(96).optional()
    })
};
```

## File: src/modules/battle-friend/battle-friend.controller.js
```javascript
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import { FriendBattleService } from "./battle-friend.service.js";
export const FriendBattleController = {
    create: asyncHandler(async (req, res) => {
        const { user_id: targetId, subject_code: subjectCode, chapter } = req.body;
        if (!targetId || !subjectCode || chapter === undefined || chapter === null) {
            throw new ApiError(400, "Battle request details are required.");
        }
        return res.status(201).json(new ApiResponse(201, await FriendBattleService.create(req.user._id, targetId, subjectCode, chapter), "Battle request sent."));
    }),
    cancel: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await FriendBattleService.cancel(req.user._id, req.params.requestId), "Battle request cancelled."))),
    accept: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await FriendBattleService.accept(req.user._id, req.params.requestId), "Battle started."))),
    reject: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await FriendBattleService.reject(req.user._id, req.params.requestId), "Battle request rejected.")))
};
```

## File: src/modules/battle-friend/battle-friend.routes.js
```javascript
import { Router } from "express";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { FriendBattleController } from "./battle-friend.controller.js";
export const friendBattleRouter = Router();
friendBattleRouter.use(authenticateUser);
friendBattleRouter.post("/", FriendBattleController.create);
friendBattleRouter.post("/:requestId/accept", FriendBattleController.accept);
friendBattleRouter.post("/:requestId/reject", FriendBattleController.reject);
friendBattleRouter.post("/:requestId/cancel", FriendBattleController.cancel);
friendBattleRouter.delete("/:requestId", FriendBattleController.cancel);
```

## File: src/modules/chat/chat.constants.js
```javascript
export const CHAT_CONFIG = Object.freeze({
    MAX_MESSAGE_LENGTH: 500,
    RATE_LIMIT: 50,
    RATE_WINDOW_SECONDS: 60,
    HISTORY_LIMIT: 100
});
```

## File: src/modules/chat/chat.controller.js
```javascript
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { ChatService } from "./chat.service.js";
export const ChatController = {
    list: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await ChatService.list(req.user._id, req.params.userId), "Chat loaded."))),
    send: asyncHandler(async (req, res) => res.status(201).json(new ApiResponse(201, await ChatService.send(req.user._id, req.params.userId, req.body.text), "Message sent.")))
};
```

## File: src/modules/chat/chat.routes.js
```javascript
import { Router } from "express";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { ChatController } from "./chat.controller.js";
export const chatRouter = Router();
chatRouter.use(authenticateUser);
chatRouter.get("/:userId", ChatController.list);
chatRouter.post("/:userId", ChatController.send);
```

## File: src/modules/leaderboard/leaderboard.controller.js
```javascript
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { LeaderboardService } from "./leaderboard.service.js";
export const LeaderboardController = {
    top: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await LeaderboardService.top(), "Leaderboard loaded."))),
    dashboard: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await LeaderboardService.dashboard(req.user._id), "Dashboard leaderboard loaded."))),
    me: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await LeaderboardService.me(req.user._id), "Leaderboard position loaded.")))
};
```

## File: src/modules/leaderboard/leaderboard.routes.js
```javascript
import { Router } from "express";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { LeaderboardController } from "./leaderboard.controller.js";
export const leaderboardRouter = Router();
leaderboardRouter.get("/", LeaderboardController.top);
leaderboardRouter.get("/dashboard", authenticateUser, LeaderboardController.dashboard);
leaderboardRouter.get("/me", authenticateUser, LeaderboardController.me);
```

## File: src/modules/notification/notification.controller.js
```javascript
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { NotificationService } from "./notification.service.js";
export const NotificationController = {
    list: asyncHandler(async (req, res) => res.json(new ApiResponse(200,
        await NotificationService.list(req.user._id), "Notifications loaded."))),
    markSeen: asyncHandler(async (req, res) => res.json(new ApiResponse(200,
        await NotificationService.markSeen(req.user._id, req.body?.ids), "Notifications marked as seen.")))
};
```

## File: src/modules/notification/notification.routes.js
```javascript
import { Router } from "express";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { NotificationController } from "./notification.controller.js";
export const notificationRouter = Router();
notificationRouter.use(authenticateUser);
notificationRouter.get("/", NotificationController.list);
notificationRouter.post("/seen", NotificationController.markSeen);
```

## File: src/modules/profile/badges/badge.config.js
```javascript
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
});
export const BADGE_TIMEZONE = "Asia/Dhaka";
export const BATTLE_RETENTION_LIMIT = 100;
export const BUTCHER_WINDOW_DAYS = 7;
export const DEADEYE_MIN_BATTLES = 50;
export const PREVIOUS_HOLDERS_LIMIT = 20;
export const DEFAULT_BADGE_DEFINITIONS = Object.freeze([
  {
    badgeSlug: BADGE_SLUGS.ARCHITECT,
    maxHolders: 1,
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
```

## File: src/modules/profile/badges/badge.controller.js
```javascript
import { ApiResponse } from "../../../utils/ApiResponse.js";
import { asyncHandler } from "../../../middlewares/asyncHandler.middleware.js";
import {
  getUserBadgeProfile,
  getChampionsShowcase,
  getRecentBadgeHistory,
  setManualBadgeHolders,
} from "./badge.service.js";
import { runDailyBadgeEvaluation } from "./badge.cron.js";
export const getChampionsHandler = asyncHandler(async (req, res) => {
  const champions = await getChampionsShowcase();
  return res
    .status(200)
    .json(new ApiResponse(200, champions, "Champions list fetched successfully."));
});
export const getBadgeHistoryHandler = asyncHandler(async (req, res) => {
  const { limit, badgeSlug } = req.query;
  const history = await getRecentBadgeHistory({ limit, badgeSlug });
  return res
    .status(200)
    .json(new ApiResponse(200, history, "Badge history fetched successfully."));
});
export const getMyBadgesHandler = asyncHandler(async (req, res) => {
  const userId = req.user?._id || req.user?.id;
  const badgeProfile = await getUserBadgeProfile(userId);
  return res
    .status(200)
    .json(new ApiResponse(200, badgeProfile, "User badges fetched successfully."));
});
export const setManualBadgeHandler = asyncHandler(async (req, res) => {
  const { badgeSlug } = req.params;
  const { userIds, maxHolders, metricValue } = req.body;
  const updated = await setManualBadgeHolders({
    badgeSlug,
    userIds,
    maxHolders,
    metricValue,
  });
  return res
    .status(200)
    .json(new ApiResponse(200, updated, `Badge '${badgeSlug}' updated.`));
});
export const triggerBadgeEvaluationHandler = asyncHandler(async (req, res) => {
  const force = Boolean(req.body?.force);
  const result = await runDailyBadgeEvaluation({ force });
  return res
    .status(200)
    .json(new ApiResponse(200, result, "Badge evaluation executed."));
});
```

## File: src/modules/profile/badges/badge.cron.js
```javascript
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
import { invalidateBadgeCache, syncBadgesToRedis } from "./badge.redis.js";
import { withBadgeAllocationLock } from "./badge.lock.js";
let scheduledTask = null;
let isEvaluating = false;
export async function runDailyBadgeEvaluation({ force = false } = {}) {
  if (isEvaluating) {
    AppLogger.warn("[Badges] Evaluation already in progress, skipping duplicate trigger.");
    return { skipped: true, reason: "already_running" };
  }
  isEvaluating = true;
  try {
    const lock = await withBadgeAllocationLock(async () => {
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
          autoStates.every((state) => state.lastEvaluatedDateKey === todayKey);
        if (allAlreadyEvaluatedToday) {
          let redisSummary = { synced: false };
          try {
            redisSummary = await syncBadgesToRedis({ lockHeld: true });
          } catch (error) {
            AppLogger.error("[Badges] Cache refresh failed for today's existing allocation.", error, {
              component: "badge-cache",
            });
          }
          return {
            skipped: true,
            reason: "already_evaluated_today",
            dateKey: todayKey,
            redisSummary,
          };
        }
      }
      await invalidateBadgeCache();
      const result = await evaluateAllAutomaticBadges(now);
      let redisSummary = { synced: false };
      try {
        redisSummary = await syncBadgesToRedis({ lockHeld: true });
      } catch (error) {
        AppLogger.error("[Badges] Evaluation persisted but cache refresh failed.", error, {
          component: "badge-cache",
        });
      }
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
    });
    return lock.acquired
      ? lock.result
      : { skipped: true, reason: "allocation_in_progress" };
  } finally {
    isEvaluating = false;
  }
}
export async function initBadgeScheduler({ cronExpression = "5 0 * * *" } = {}) {
  await ensureDefaultBadgeStates();
  try {
    await syncBadgesToRedis();
  } catch (error) {
    AppLogger.error("[Badges] Initial Redis cache sync failed; API reads will use MongoDB.", error, {
      component: "badge-cache",
    });
  }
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
    try {
      await runDailyBadgeEvaluation({ force: true });
    } catch (error) {
      AppLogger.error("[Badges] Initial evaluation failed; daily cron remains scheduled.", error, {
        component: "badge-allocation",
      });
    }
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
```

## File: src/modules/profile/badges/badge.routes.js
```javascript
import { Router } from "express";
import { authenticateUser } from "../../../middlewares/auth.middleware.js";
import { verifyAdmin } from "../../../middlewares/admin.middleware.js";
import {
  getChampionsHandler,
  getBadgeHistoryHandler,
  getMyBadgesHandler,
  setManualBadgeHandler,
  triggerBadgeEvaluationHandler,
} from "./badge.controller.js";
const router = Router();
// Public / Authenticated Showcase & Throne Log
router.get("/champions", authenticateUser, getChampionsHandler);
router.get("/history", authenticateUser, getBadgeHistoryHandler);
// Current user badge
router.get("/me", authenticateUser, getMyBadgesHandler);
// Creator / Admin Controls (Architect assignment, maxHolders scaling, manual eval trigger)
// router.put("/admin/:badgeSlug", authenticateUser, verifyAdmin, setManualBadgeHandler);
// router.post("/admin/evaluate", authenticateUser, verifyAdmin, triggerBadgeEvaluationHandler);
export default router;
```

## File: src/modules/profile/badges/badgeHistory.model.js
```javascript
import mongoose from "mongoose";
const badgeHistorySchema = new mongoose.Schema(
  {
    badgeSlug: {
      type: String,
      required: true,
      index: true,
    },
    dateKey: {
      type: String, // "YYYY-MM-DD" in Asia/Dhaka
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      enum: ["AWARDED", "DETHRONED", "VACATED", "MANUAL_SET"],
    },
    toUserIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    fromUserIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    metricSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: null, // e.g. { metricValue: 92.5, sampleSize: 50 }
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);
badgeHistorySchema.index({ badgeSlug: 1, createdAt: -1 });
export const BadgeHistory = mongoose.model("BadgeHistory", badgeHistorySchema);
```

## File: src/modules/profile/badges/badgeState.model.js
```javascript
import mongoose from "mongoose";
import { EVALUATION_METRICS } from "./badge.config.js";
const holderEntrySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    rank: {
      type: Number,
      required: true,
      min: 1,
    },
    metricValue: {
      type: Number,
      required: true,
      default: 0,
    },
    sampleSize: {
      type: Number,
      default: null,
    },
    assignedDateKey: {
      type: String,
      required: true,
    },
    assignedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);
const previousHolderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    dethronedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    metricValue: {
      type: Number,
      default: 0,
    },
    heldFromDateKey: {
      type: String,
      default: null,
    },
    lostOnDateKey: {
      type: String,
      required: true,
    },
    lostAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);
const badgeStateSchema = new mongoose.Schema(
  {
    badgeSlug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    maxHolders: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
    },
    evaluationMetric: {
      type: String,
      required: true,
      enum: Object.values(EVALUATION_METRICS),
    },
    evaluationProcess: {
      type: String,
      default: "",
    },
    holders: {
      type: [holderEntrySchema],
      default: [],
    },
    previousHolders: {
      type: [previousHolderSchema],
      default: [],
    },
    lastEvaluatedDateKey: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);
badgeStateSchema.index({ "holders.userId": 1 });
export const BadgeState = mongoose.model("BadgeState", badgeStateSchema);
```

## File: src/modules/user/friendship.utils.js
```javascript
export const relationFrom = (entries, otherId) => (entries || [])
    .filter((item) => item?.user != null && String(item.user) === String(otherId))
    .reduce((latest, item) => {
        if (!latest) return item;
        const toTimestamp = (entry) => {
            const value = new Date(entry.updatedAt || 0).getTime();
            return Number.isFinite(value) ? value : 0;
        };
        const latestAt = toTimestamp(latest);
        const itemAt = toTimestamp(item);
        return itemAt >= latestAt ? item : latest;
    }, null);
export const uniqueFriendIds = (entries) => {
    const ids = new Set();
    for (const item of entries || []) {
        const userId = item?.user;
        if (userId == null) continue;
        const id = String(userId);
        if (id && id !== "[object Object]") ids.add(id);
    }
    return [...ids];
};
export const resolveFriendStatus = (viewerEntry, targetEntry, viewerId, targetId) => {
    const candidates = [
        { entry: viewerEntry, fallback: "pending_sent" },
        { entry: targetEntry, fallback: "pending_received" }
    ].filter(({ entry }) => entry);
    if (!candidates.length) {
        return { relationStatus: "none", friendStatus: "none", friendshipStatus: "none", requestSentAt: null };
    }
    const timestamp = (entry) => {
        const value = new Date(entry.updatedAt || 0).getTime();
        return Number.isFinite(value) ? value : 0;
    };
    const latestAt = Math.max(...candidates.map(({ entry }) => timestamp(entry)));
    const latest = candidates.filter(({ entry }) => timestamp(entry) === latestAt);
    if (latest.some(({ entry }) => entry.status === "accepted")) {
        return { relationStatus: "accepted", friendStatus: "friends", friendshipStatus: "friends", requestSentAt: null };
    }
    if (latest.some(({ entry }) => entry.status === "rejected")) {
        return { relationStatus: "rejected", friendStatus: "none", friendshipStatus: "none", requestSentAt: null };
    }
    const requested = latest.find(({ entry }) => entry.status === "requested" && (
        entry.requestedBy
            ? String(entry.requestedBy) === String(viewerId) || String(entry.requestedBy) === String(targetId)
            : true
    ));
    if (!requested) return { relationStatus: "none", friendStatus: "none", friendshipStatus: "none", requestSentAt: null };
    const { entry, fallback } = requested;
    const sentByViewer = entry.requestedBy
        ? String(entry.requestedBy) === String(viewerId)
        : fallback === "pending_sent";
    return {
        relationStatus: "requested",
        friendStatus: sentByViewer ? "pending_sent" : "pending_received",
        friendshipStatus: sentByViewer ? "pending_out" : "pending_in",
        requestSentAt: entry.updatedAt || null
    };
};
```

## File: src/modules/user/user.controller.js
```javascript
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { UserService } from "./user.service.js";
export const UserController = {
    me: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await UserService.profile(req.user._id), "Profile loaded."))),
    publicProfile: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await UserService.publicProfile(req.params.userId, req.user._id), "Profile loaded."))),
    friends: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await UserService.friends(req.user._id), "Friends loaded."))),
    search: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await UserService.search(req.user._id, req.body?.username), "Users found."))),
    update: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await UserService.updateProfile(req.user._id, req.body, req.avatar), "Profile updated."))),
    request: asyncHandler(async (req, res) => res.status(201).json(new ApiResponse(201, await UserService.requestFriend(req.user._id, req.params.userId), "Friend request sent."))),
    cancelRequest: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await UserService.cancelFriendRequest(req.user._id, req.params.userId), "Friend request cancelled."))),
    respond: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await UserService.respondFriend(req.user._id, req.params.userId, req.body?.accept), "Friend request updated."))),
    remove: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await UserService.unfriend(req.user._id, req.params.userId), "Friend removed.")))
};
```

## File: src/modules/user/user.routes.js
```javascript
import { Router } from "express";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { handleAvatarUpload } from "../../middlewares/upload.middleware.js";
import { UserController } from "./user.controller.js";
export const userRouter = Router();
userRouter.use(authenticateUser);
userRouter.get("/me", UserController.me);
userRouter.get("/friends", UserController.friends);
userRouter.post("/search", UserController.search);
userRouter.patch("/me", handleAvatarUpload, UserController.update);
userRouter.get("/:userId/profile", UserController.publicProfile);
userRouter.post("/:userId/friend-request", UserController.request);
userRouter.post("/:userId/friend-response", UserController.respond);
userRouter.delete("/:userId/friend-request", UserController.cancelRequest);
userRouter.delete("/friends/:userId", UserController.remove);
userRouter.delete("/:userId/friend", UserController.remove);
```

## File: src/queues/main.queue.js
```javascript
import { Queue } from "bullmq";
import { serverConfig } from "../config/env.js";
import { QUEUE_NAME, redisConnectionOptions } from "../config/queue.js";
import { AppLogger } from "../utils/logger.js";
export const mainQueue = new Queue(QUEUE_NAME, {
    connection: redisConnectionOptions,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 5000,
        },
        removeOnComplete: {
            age: 24 * 3600,
            count: 1000,
        },
        removeOnFail: {
            age: 7 * 24 * 3600,
            count: 5000,
        },
    }
});
// 3. Mount structural lifecycle event hooks and track readiness
mainQueue.waitUntilReady()
    .then(() => {
        AppLogger.info("Redis BullMQ connection initialized and queue cluster ready", {
            component: "main-queue",
            service: serverConfig.serviceName,
            queueName: mainQueue.name
        });
    })
    .catch((err) => {
        AppLogger.error("BullMQ infrastructure bootstrapping initialization failed", err, {
            component: "main-queue"
        });
    });
export const closeMainQueue = () => mainQueue.close();
```

## File: src/services/cache.service.js
```javascript
import { redis } from "../config/redis.js";
import { AppLogger } from "../utils/logger.js";
export const CacheService = {
  async get(key) {
    try {
      const data = await redis.get(key);
      if (!data) return null;
      return data;
    } catch (error) {
      AppLogger.error(`Cache read operation failed for key: ${key}`, error);
      throw error;
    }
  },
  async getDel(key) {
    try {
      return await redis.getdel(key);
    } catch (error) {
      AppLogger.error(`Cache read-and-delete operation failed for key: ${key}`, error);
      throw error;
    }
  },
  async set(key, value, ttlInSeconds) {
    if (!Number.isSafeInteger(ttlInSeconds) || ttlInSeconds <= 0) {
      const error = new Error(`Cache injection rejected: Valid positive TTL duration is required. Found: ${ttlInSeconds}`);
      AppLogger.error("Cache argument boundary violation detected", error, { key });
      throw error;
    }
    try {
      const stringifiedValue = typeof value === "object" ? JSON.stringify(value) : String(value);
      await redis.set(key, stringifiedValue, "EX", ttlInSeconds);
      return true;
    } catch (error) {
      AppLogger.error(`Cache write operation failed for key: ${key}`, error);
      throw error;
    }
  },
  async setIfAbsent(key, value, ttlInSeconds) {
    if (!Number.isSafeInteger(ttlInSeconds) || ttlInSeconds <= 0) {
      throw new Error(`Cache injection rejected: Valid positive TTL duration is required. Found: ${ttlInSeconds}`);
    }
    try {
      const stringifiedValue = typeof value === "object" ? JSON.stringify(value) : String(value);
      return (await redis.set(key, stringifiedValue, "EX", ttlInSeconds, "NX")) === "OK";
    } catch (error) {
      AppLogger.error(`Conditional cache write failed for key: ${key}`, error);
      throw error;
    }
  },
  async del(key) {
    try {
      const result = await redis.del(key);
      return result > 0;
    } catch (error) {
      AppLogger.error(`Cache eviction failed for key: ${key}`, error);
      throw error;
    }
  },
  async exists(key) {
    try {
      const result = await redis.exists(key);
      return result === 1;
    } catch (error) {
      AppLogger.error(`Cache existence check failed for key: ${key}`, error);
      throw error;
    }
  },
  async increment(key) {
    try {
      return await redis.incr(key);
    } catch (error) {
      AppLogger.error(`Cache atomic increment execution failed for key: ${key}`, error);
      throw error;
    }
  },
  async getTTL(key) {
    try {
      const ttl = await redis.ttl(key);
      if (ttl === -2 || ttl === -1) {
        return null;
      }
      return ttl; 
    } catch (error) {
      AppLogger.error(`Cache TTL extraction failed for key: ${key}`, error);
      throw error;
    }
  }
};
```

## File: src/utils/ApiError.js
```javascript
class ApiError extends Error {
    constructor(
        statusCode,
        message = "Something went wrong.",
        errors = [],
        stack = ""
    ) {
        super(message)
        this.statusCode = statusCode
        this.data = null
        this.success = false
        this.errors = errors
        this.severity = "error" // By default remain as error
        if (stack) {
            this.stack = stack
        } else {
            Error.captureStackTrace(this, this.constructor)
        }
    }
    asWarn() { this.severity = "warn"; return this; }
    asFatal() { this.severity = "fatal"; return this; }
    asInfo() { this.severity = "info"; return this; }
    asDebug() { this.severity = "debug"; return this; }
    asError() { this.severity = "error"; return this; }
}
export { ApiError }
```

## File: src/utils/ApiResponse.js
```javascript
class ApiResponse{
    constructor(statusCode,data,message="Success"){
        this.statusCode=statusCode
        this.data=data
        this.message=message
        this.success=statusCode<400
    }
}
export {ApiResponse}
```

## File: src/utils/calculateBattlePoints.js
```javascript
/**
 * Calculates the points a player gains or loses in a single MCQ battle.
 * 
 * @param {string} outcome - The result of the match ('win', 'loss', or 'draw')
 * @param {number} correctCount - Number of correct answers
 * @param {number} wrongCount - Number of wrong or timed-out answers
 * @param {number} timeUsedSeconds - Time spent answering completed rounds
 * @param {number} totalTimeSeconds - Time budget for those completed rounds
 * @returns {number} Net points earned or lost (rounded to nearest integer)
 */
const DEFAULT_TOTAL_TIME_SECONDS = 750;
export function calculateBattlePoints(
    outcome,
    correctCount,
    wrongCount,
    timeUsedSeconds,
    totalTimeSeconds = DEFAULT_TOTAL_TIME_SECONDS
) {
    if (!["win", "loss", "draw"].includes(outcome)) {
        throw new TypeError("Battle outcome must be win, loss, or draw.");
    }
    if (![correctCount, wrongCount, timeUsedSeconds, totalTimeSeconds]
        .every(Number.isFinite)
        || correctCount < 0
        || wrongCount < 0
        || timeUsedSeconds < 0
        || totalTimeSeconds < 0) {
        throw new TypeError("Battle point inputs must be non-negative finite numbers.");
    }
    // 1. Determine base points from match outcome
    let outcomePoints = 0;
    if (outcome === 'win') outcomePoints = 15;
    else if (outcome === 'draw') outcomePoints = 5;
    else if (outcome === 'loss') outcomePoints = -10;
    // 2. Calculate accuracy performance points
    const accuracyPoints = (correctCount * 2) - (wrongCount * 1);
    // 3. Calculate speed bonus based on remaining time
    // Ensure time left doesn't accidentally go below 0 due to edge case latency
    const timeLeft = Math.max(0, totalTimeSeconds - timeUsedSeconds);
    const speedBonus = totalTimeSeconds === 0 ? 0 : (timeLeft / totalTimeSeconds) * 5;
    // 4. Sum up total points earned in this specific match
    let netMatchPoints = outcomePoints + accuracyPoints + speedBonus;
    // Return the rounded integer (e.g., 42.3 becomes 42)
    return Math.max(0, Math.round(netMatchPoints));
}
```

## File: src/utils/cookieOptions.js
```javascript
import { serverConfig } from "../config/env.js";
import { securityConfig } from "../config/env.js";
const expiryMs = securityConfig.tokens.refreshTokenExpiry * 1000;
export const cookieOptions = {
    httpOnly: true, // Prevents XSS script read access
    secure: serverConfig.env === "production", // HTTPS only in production
    sameSite: "Lax",
    maxAge: expiryMs,
    path: "/" // Crucial: Explicitly defines the routing scope root
};
// FIXED: Clean export configuration built specifically for clearing actions safely
export const clearCookieOptions = {
    httpOnly: true,
    secure: serverConfig.env === "production",
    sameSite: "Lax",
    path: "/"
};
```

## File: src/utils/createRedisCommand.js
```javascript
import { waitForRedisReady } from "./waitForRedisReady.js";
export const createRedisCommand = (client, timeoutMs = 10000) =>
    async (...args) => {
        await waitForRedisReady(client, timeoutMs);
        return client.call(...args);
    };
```

## File: src/utils/enrichBadges.js
```javascript
import { getUsersBadgeMap } from "../modules/profile/badges/badge.redis.js";
export const EMPTY_BADGE = Object.freeze({ hasBadge: false, code: null });
export const badgeDto = (code = null) => code
  ? { hasBadge: true, code }
  : { ...EMPTY_BADGE };
const userIdOf = (user) => user?._id ?? user?.id ?? user?.userId;
export const attachBadgesToUser = (user, badgeMap) => {
  if (!user) return user;
  const userId = userIdOf(user);
  const badge = userId ? badgeMap?.[String(userId)] : null;
  return { ...user, badge: badgeDto(badge?.code) };
};
export const attachBadgesToUsers = async (users) => {
  if (!Array.isArray(users) || users.length === 0) return users || [];
  const ids = users.map(userIdOf).filter(Boolean).map(String);
  if (ids.length === 0) return users.map((user) => attachBadgesToUser(user, {}));
  const badgeMap = await getUsersBadgeMap(ids);
  return users.map((user) => attachBadgesToUser(user, badgeMap));
};
```

## File: src/utils/isValidRefreshToken.js
```javascript
import { User } from "../models/user.model.js";
import { Session } from "../models/session.model.js";
import { ApiError } from "./ApiError.js";
import { securityConfig } from "../config/env.js";
import mongoose from "mongoose";
import { jwtDecrypt } from "jose";
const isValidRefreshToken = async (userRefreshToken) => {
  if (!userRefreshToken) {
    throw new ApiError(401, "Refresh token is missing.");
  }
  let decodedPayload;
  try {
    const { payload } = await jwtDecrypt(
      userRefreshToken,
      securityConfig.tokens.refreshTokenSecret
    );
    decodedPayload = payload;
  } catch {
    throw new ApiError(401, "Refresh token is invalid or expired.");
  }
  if (
    typeof decodedPayload?.sessionId !== "string" ||
    !mongoose.isValidObjectId(decodedPayload.sessionId) ||
    typeof decodedPayload?.userId !== "string" ||
    !mongoose.isValidObjectId(decodedPayload.userId) ||
    !Number.isSafeInteger(decodedPayload.tokenVersion)
  ) {
    throw new ApiError(401, "Malformed token structure payload.");
  }
  const [session, user] = await Promise.all([
    Session.findOne({
      _id: decodedPayload.sessionId,
      user: decodedPayload.userId,
      isValid: true,
      expiresAt: { $gt: new Date() }
    }),
    User.findById(decodedPayload.userId).select("_id tokenVersion status")
  ]);
  if (!session) {
    throw new ApiError(401, "Session has expired or been revoked.");
  }
  if (!user || user.status !== "ACTIVE" || decodedPayload.tokenVersion !== user.tokenVersion) {
    throw new ApiError(401, "The user account or session is no longer active.");
  }
  const isMatched = await session.isRefreshTokenCorrect(userRefreshToken);
  if (!isMatched) {
    throw new ApiError(409, "Refresh token has already been rotated. Retry with the latest token.").asInfo();
  }
  return decodedPayload;
};
export { isValidRefreshToken };
```

## File: src/utils/logger.js
```javascript
import { getContextLogger } from "../config/context.js";
export const AppLogger = {
  info(message, metadata = {}) {
    getContextLogger().info(metadata, message);
  },
  warn(message, metadata = {}) {
    getContextLogger().warn(metadata, message);
  },
  debug(message, metadata = {}) {
    getContextLogger().debug(metadata, message);
  },
  error(message, error, extraMetadata = {}) {
    const logPayload = { ...extraMetadata };
    if (error) logPayload.err = error instanceof Error ? error : new Error(String(error));
    getContextLogger().error(logPayload, message);
  },
  fatal(message, error, extraMetadata = {}) {
    const logPayload = { ...extraMetadata };
    if (error) logPayload.err = error instanceof Error ? error : new Error(String(error));
    getContextLogger().fatal(logPayload, message);
  }
};
```

## File: src/utils/mobileGoogleAuth.js
```javascript
import crypto from "crypto";
import { redis } from "../config/redis.js";
import { serverConfig } from "../config/env.js";
import { securityConfig } from "../config/env.js";
const CODE_TTL_SECONDS = 60;
const STATE_TTL_MS = 10 * 60 * 1000;
const stateSecret = securityConfig.tokens.accessTokenSecret;
export const isMobilePlatform = (req) =>
    String(req?.get?.("X-Client-Platform") || "").trim().toLowerCase() === "mobile";
export const isAllowedMobileRedirect = (redirect) => {
    if (typeof redirect !== "string" || !redirect) return false;
    if (serverConfig.mobileAppRedirects.includes(redirect)) return true;
    if (serverConfig.env === "production") return false;
    try {
        const url = new URL(redirect);
        return url.protocol === "exp:" || url.protocol === "khelba:";
    } catch {
        return false;
    }
};
export const signMobileState = ({ redirect, state }) => {
    const payload = {
        mobile: true,
        redirect,
        state,
        exp: Date.now() + STATE_TTL_MS
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = crypto.createHmac("sha256", stateSecret).update(encoded).digest("base64url");
    return `${encoded}.${signature}`;
};
export const verifyMobileState = (signedState) => {
    if (typeof signedState !== "string") return null;
    const parts = signedState.split(".");
    if (parts.length !== 2) return null;
    const [encoded, signature] = parts;
    const expected = crypto.createHmac("sha256", stateSecret).update(encoded).digest("base64url");
    const signatureBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (signatureBuffer.length !== expectedBuffer.length
        || !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) return null;
    try {
        const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
        if (!payload.mobile || payload.exp < Date.now()) return null;
        if (!isAllowedMobileRedirect(payload.redirect)) return null;
        if (!/^[A-Za-z0-9_-]{16,128}$/.test(String(payload.state || ""))) return null;
        return payload;
    } catch {
        return null;
    }
};
export const buildAppRedirect = (redirect, params) => {
    const url = new URL(redirect);
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    });
    return url.toString();
};
export const issueMobileGoogleCode = async ({ userId, redirect }) => {
    const code = crypto.randomBytes(32).toString("hex");
    await redis.set(
        `auth:mobile-google-code:${crypto.createHash("sha256").update(code).digest("hex")}`,
        JSON.stringify({ userId: String(userId), redirect }),
        "EX",
        CODE_TTL_SECONDS,
        "NX"
    );
    return code;
};
export const consumeMobileGoogleCode = async ({ code, redirect }) => {
    if (!/^[a-f0-9]{64}$/i.test(String(code || ""))) return null;
    if (typeof redirect !== "string" || !isAllowedMobileRedirect(redirect)) return null;
    const key = `auth:mobile-google-code:${crypto.createHash("sha256").update(String(code)).digest("hex")}`;
    const raw = await redis.getdel(key);
    if (!raw) return null;
    try {
        const record = JSON.parse(raw);
        return record.redirect === redirect ? record.userId : null;
    } catch {
        return null;
    }
};
```

## File: src/utils/queuePayload.js
```javascript
import { EncryptJWT, jwtDecrypt } from "jose";
import { securityConfig } from "../config/env.js";
const SYSTEM_SECRET = Buffer.from(securityConfig.systemSecret, "hex");
export const encryptQueuePayload = (payload) =>
    new EncryptJWT(payload)
        .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
        .encrypt(SYSTEM_SECRET);
export const decryptQueuePayload = async (encryptedPayload) => {
    const { payload } = await jwtDecrypt(encryptedPayload, SYSTEM_SECRET);
    return payload;
};
```

## File: src/utils/streak.js
```javascript
export const dateInTimezone = (date, timeZone) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);
    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
    return `${values.year}-${values.month}-${values.day}`;
};
export const daysBetweenDateKeys = (from, to) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from || "") || !/^\d{4}-\d{2}-\d{2}$/.test(to || "")) {
        return null;
    }
    const fromTime = Date.parse(`${from}T00:00:00.000Z`);
    const toTime = Date.parse(`${to}T00:00:00.000Z`);
    if (!Number.isFinite(fromTime) || !Number.isFinite(toTime)) return null;
    return (toTime - fromTime) / 86400000;
};
export const calculateStreak = (previous = {}, activityDate, timeZone) => {
    const today = dateInTimezone(activityDate, timeZone);
    const lastMatchDate = previous.lastMatchDate || null;
    const current = Number.isFinite(Number(previous.currentStreak))
        ? Number(previous.currentStreak)
        : 0;
    const longest = Number.isFinite(Number(previous.longest_streak))
        ? Number(previous.longest_streak)
        : 0;
    let currentStreak = current;
    if (!lastMatchDate) currentStreak = 1;
    else if (today > lastMatchDate) {
        currentStreak = daysBetweenDateKeys(lastMatchDate, today) === 1 ? current + 1 : 1;
    }
    const effectiveDate = lastMatchDate && today < lastMatchDate ? lastMatchDate : today;
    return {
        currentStreak,
        longest_streak: Math.max(longest, currentStreak),
        lastMatchDate: effectiveDate,
        timezone: timeZone
    };
};
export const isStreakActive = (streak = {}, now, timeZone) => {
    const lastActivityDate = streak.lastMatchDate;
    if (!lastActivityDate) return false;
    const today = dateInTimezone(now, timeZone);
    const daysSinceActivity = daysBetweenDateKeys(lastActivityDate, today);
    return daysSinceActivity === 0 || daysSinceActivity === 1;
};
```

## File: src/utils/transaction.js
```javascript
import mongoose from "mongoose";
export const runInTransaction = async (work) => {
    const session = await mongoose.startSession();
    try {
        let result;
        await session.withTransaction(async () => {
            result = await work(session);
        });
        return result;
    } finally {
        await session.endSession();
    }
};
```

## File: src/utils/waitForRedisReady.js
```javascript
export const waitForRedisReady = (client, timeoutMs = 10000) => {
    if (client.status === "ready") return Promise.resolve();
    if (client.status === "end") {
        return Promise.reject(new Error("Redis connection has ended."));
    }
    return new Promise((resolve, reject) => {
        let timer;
        const cleanup = () => {
            clearTimeout(timer);
            client.removeListener("ready", onReady);
            client.removeListener("end", onEnd);
        };
        const onReady = () => {
            if (client.status !== "ready") return;
            cleanup();
            resolve();
        };
        const onEnd = () => {
            cleanup();
            reject(new Error("Redis connection ended before becoming ready."));
        };
        client.on("ready", onReady);
        client.on("end", onEnd);
        timer = setTimeout(() => {
            cleanup();
            reject(new Error(`Redis did not become ready within ${timeoutMs}ms.`));
        }, timeoutMs);
        timer.unref?.();
        onReady();
    });
};
```

## File: src/workers/handlers/battle/bot-chat.handler.js
```javascript
import { randomUUID } from "node:crypto";
import { AppLogger } from "../../../utils/logger.js";
import {
    BATTLE_BOT_CHAT,
    BATTLE_CHAT,
    BATTLE_EVENTS,
    BATTLE_TTL_SECONDS
} from "../../../modules/battle/battle.constants.js";
import {
    classifyBotChatIntent,
    contextualizeBotChatCategory,
    getBotChatCandidates,
    getBotChatTypingDelay
} from "../../../modules/battle/battle.bot-chat.dialogues.js";
import {
    APPEND_BOT_CHAT_SCRIPT,
    BATTLE_KEYS,
    RESERVE_BOT_CHAT_PHRASE_SCRIPT,
    redisCall
} from "../../../modules/battle/battle.redis.js";
import {
    scheduleBotChatSend
} from "../../../modules/battle/battle.jobs.js";
import { redis } from "../../../config/redis.js";
import { emitBattlePlayers } from "./socketEmitter.js";
const getBattleState = async (battleId) => {
    const raw = await redis.get(BATTLE_KEYS.payload(battleId));
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch (error) {
        AppLogger.error("Bot chat found corrupt battle state", error, {
            component: "battle-bot-chat",
            battleId
        });
        throw error;
    }
};
const releaseBotChatLock = async (battleId, lockToken) => {
    await redis.eval(
        "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end return 0",
        1,
        BATTLE_KEYS.botChatPending(battleId),
        lockToken
    );
};
export const startBotChat = async ({
    battleId,
    botUserId,
    humanUserId,
    message,
    category,
    roundIndex,
    proactive = false
} = {}) => {
    if (
        typeof battleId !== "string" ||
        (typeof category !== "string" && typeof message !== "string")
    ) {
        throw new TypeError("Bot-chat job payload is invalid.");
    }
    const state = await getBattleState(battleId);
    if (
        !state?.isBot ||
        state.phase !== "active" ||
        !state.botuserid ||
        (botUserId && state.botuserid !== botUserId) ||
        !state.bot_chat_personality
    ) return;
    const botId = state.botuserid;
    const replyToUserId = proactive
        ? state.players.find((playerId) => playerId !== botId)
        : humanUserId;
    if (!replyToUserId || replyToUserId === botId || !state.players.includes(replyToUserId)) return;
    if (proactive && state.bot_can_proactively_chat !== true) return;
    const lockToken = randomUUID();
    const lockKey = BATTLE_KEYS.botChatPending(battleId);
    const acquired = await redis.set(
        lockKey,
        lockToken,
        "EX",
        BATTLE_BOT_CHAT.CHAT_PENDING_TTL_SECONDS,
        "NX"
    );
    if (!acquired) return;
    let scheduled = false;
    try {
        let responseCategory = category;
        if (!proactive && typeof message === "string") {
            const recentEntries = await redis.lrange(BATTLE_KEYS.chat(battleId), -12, -1);
            const recentMessages = recentEntries.map((entry) => {
                try {
                    return JSON.parse(entry);
                } catch (error) {
                    AppLogger.error("Bot chat found a corrupt chat-history entry", error, {
                        component: "battle-bot-chat",
                        battleId
                    });
                    throw error;
                }
            });
            let skippedCurrentMessage = false;
            const recentHumanMessages = [];
            for (const chatMessage of recentMessages.reverse()) {
                if (chatMessage?.userId !== humanUserId || typeof chatMessage.text !== "string") {
                    continue;
                }
                if (!skippedCurrentMessage && chatMessage.text === message) {
                    skippedCurrentMessage = true;
                    continue;
                }
                recentHumanMessages.push(chatMessage.text);
            }
            recentHumanMessages.reverse();
            responseCategory = classifyBotChatIntent(message, recentHumanMessages);
        }
        const contextualCategory = contextualizeBotChatCategory(
            state,
            responseCategory,
            replyToUserId,
            roundIndex
        );
        const candidates = getBotChatCandidates(state.bot_chat_personality, contextualCategory);
        const reserved = await redisCall(
            RESERVE_BOT_CHAT_PHRASE_SCRIPT,
            [BATTLE_KEYS.payload(battleId), BATTLE_KEYS.botChatState(battleId)],
            [
                botId,
                String(BATTLE_TTL_SECONDS.BATTLE_STATE),
                ...candidates.map(({ id }) => id)
            ]
        );
        if (reserved[0] === "NOT_ACTIVE" || reserved[0] === "MISSING" || reserved[0] === "EXHAUSTED") return;
        if (reserved[0] === "CORRUPT") throw new Error(`Battle ${battleId} state is corrupted.`);
        if (reserved[0] !== "OK") throw new Error(`Unexpected bot phrase reservation result: ${reserved[0]}`);
        const phrase = candidates.find(({ id }) => id === reserved[1]);
        if (!phrase) throw new Error("Reserved bot chat phrase is missing from the dialogue bank.");
        emitBattlePlayers(state, BATTLE_EVENTS.DISPLAY_TYPING, {
            userId: botId,
            isTyping: true
        });
        await scheduleBotChatSend(
            battleId,
            botId,
            replyToUserId,
            phrase.text,
            getBotChatTypingDelay(phrase.text.length),
            lockToken
        );
        scheduled = true;
    } catch (error) {
        emitBattlePlayers(state, BATTLE_EVENTS.DISPLAY_TYPING, {
            userId: botId,
            isTyping: false
        });
        throw error;
    } finally {
        if (!scheduled) await releaseBotChatLock(battleId, lockToken);
    }
};
export const sendBotChat = async ({
    battleId,
    botUserId,
    humanUserId,
    text,
    lockToken
} = {}) => {
    if (
        typeof battleId !== "string" ||
        typeof botUserId !== "string" ||
        typeof humanUserId !== "string" ||
        typeof text !== "string" ||
        typeof lockToken !== "string"
    ) {
        throw new TypeError("Bot-chat send job payload is invalid.");
    }
    try {
        const state = await getBattleState(battleId);
        if (
            !state?.isBot ||
            state.phase !== "active" ||
            state.botuserid !== botUserId ||
            !state.players.includes(humanUserId)
        ) return;
        const result = await redisCall(
            APPEND_BOT_CHAT_SCRIPT,
            [BATTLE_KEYS.payload(battleId), BATTLE_KEYS.chat(battleId)],
            [
                botUserId,
                text,
                String(BATTLE_CHAT.HISTORY_LIMIT),
                String(BATTLE_TTL_SECONDS.BATTLE_STATE)
            ]
        );
        if (result[0] === "NOT_ACTIVE" || result[0] === "MISSING" || result[0] === "NOT_PLAYER") return;
        if (result[0] === "CORRUPT") throw new Error(`Battle ${battleId} state is corrupted.`);
        if (result[0] !== "OK") throw new Error(`Unexpected bot chat append result: ${result[0]}`);
        emitBattlePlayers(state, BATTLE_EVENTS.DISPLAY_TYPING, {
            userId: botUserId,
            isTyping: false
        });
        emitBattlePlayers(state, BATTLE_EVENTS.CHAT_MESSAGE, JSON.parse(result[1]));
    } finally {
        await releaseBotChatLock(battleId, lockToken);
    }
};
```

## File: src/workers/handlers/battle/bot-report.js
```javascript
import { randomInt } from "node:crypto";
export const BOT_REPORT_MAX_POINTS = 5000;
export const compressBotReport = (report) => {
    const points = Number(report.battle_points) || 0;
    if (points <= BOT_REPORT_MAX_POINTS) return false;
    const scaledPoints = randomInt(1000, 2001);
    const scale = scaledPoints / points;
    const counts = report.battle_count;
    const totalBattles = Math.max(0, Math.round(counts.total * scale));
    const wins = Math.min(totalBattles, Math.round(counts.win * scale));
    const draws = Math.min(totalBattles - wins, Math.round(counts.draw * scale));
    counts.total = totalBattles;
    counts.win = wins;
    counts.draw = draws;
    counts.losses = totalBattles - wins - draws;
    const performance = report.performance;
    performance.answered_questions = Math.max(0, Math.round(performance.answered_questions * scale));
    performance.correct_answers = Math.min(
        performance.answered_questions,
        Math.max(0, Math.round(performance.correct_answers * scale))
    );
    performance.wrong_answers = Math.max(
        0,
        performance.answered_questions - performance.correct_answers
    );
    performance.timed_out_answers = Math.max(0, Math.round(performance.timed_out_answers * scale));
    performance.total_answer_time = Math.round(performance.total_answer_time * scale * 100) / 100;
    performance.accuracy = performance.answered_questions
        ? Math.round((performance.correct_answers / performance.answered_questions) * 10000) / 100
        : 0;
    report.streak.currentStreak = Math.max(0, Math.round(report.streak.currentStreak * scale));
    report.streak.longest_streak = Math.max(
        report.streak.currentStreak,
        Math.round(report.streak.longest_streak * scale)
    );
    report.battle_points = scaledPoints;
    return true;
};
```

## File: src/workers/handlers/battle/matchmaking.handler.js
```javascript
import { randomUUID } from "node:crypto";
import { createBotAnswerPlan } from "../../../modules/battle/battle.bot.js";
import { createBotChatProfile } from "../../../modules/battle/battle.bot-chat.dialogues.js";
import mongoose from "mongoose";
import { User } from "../../../models/user.model.js";
import { redis } from "../../../config/redis.js";
import { AppLogger } from "../../../utils/logger.js";
import {
    BATTLE_EVENTS,
    BATTLE_BOT_POOL_KEY,
    BATTLE_TTL_SECONDS
} from "../../../modules/battle/battle.constants.js";
import { getBattleQuestions } from "../../../modules/battle/battle.questions.js";
import { createBattleState } from "../../../modules/battle/battle.state.js";
import {
    scheduleNextQuestion
} from "../../../modules/battle/battle.jobs.js";
import {
    BATTLE_KEYS,
    ACTIVATE_MATCH_SCRIPT,
    CLEAN_WAITING_SCRIPT,
    FINISH_NO_OPPONENT_SCRIPT,
    MATCH_WITH_BOT_SCRIPT,
    RESTORE_BOT_MATCH_SCRIPT,
    ROLLBACK_MATCH_SCRIPT,
    redisCall
} from "../../../modules/battle/battle.redis.js";
import { emitBattlePlayers, emitBattleRoomEvent } from "./socketEmitter.js";
const USER_KEY_PREFIX = "battle:user:";
const notifyNoOpponent = (userId, marker) => {
    emitBattleRoomEvent(userId, BATTLE_EVENTS.NO_OPPONENT_FOUND, {
        searchId: marker.slice(marker.lastIndexOf("|") + 1)
    });
};
export const matchWithBot = async (
    { userId, queueKey, marker, subjectCode, chapter } = {},
    job
) => {
    if (
        typeof userId !== "string" ||
        typeof queueKey !== "string" ||
        typeof marker !== "string" ||
        typeof subjectCode !== "string" ||
        !Number.isSafeInteger(chapter) ||
        queueKey !== BATTLE_KEYS.queue(subjectCode, chapter) ||
        !marker.startsWith(`${queueKey}|`)
    ) {
        throw new TypeError("Bot matchmaking job payload is invalid.");
    }
    const battleId = `battle-${randomUUID()}`;
    const result = await redisCall(
        MATCH_WITH_BOT_SCRIPT,
        [
            BATTLE_KEYS.waiting(userId),
            BATTLE_KEYS.matchupWithBotJob(userId),
            BATTLE_BOT_POOL_KEY
        ],
        [
            marker,
            userId,
            battleId,
            USER_KEY_PREFIX,
            String(BATTLE_TTL_SECONDS.BATTLE_OPPONENT)
        ]
    );
    if (result[0] === "STALE" || result[0] === "IN_BATTLE") return;
    if (result[0] === "OFFLINE") return;
    if (result[0] === "NO_BOT") {
        notifyNoOpponent(userId, marker);
        AppLogger.info("No battle opponent or available bot was found", {
            component: "battle-matchmaking",
            userId
        });
        return;
    }
    if (result[0] === "PROFILE_MISSING") {
        await redisCall(
            CLEAN_WAITING_SCRIPT,
            [BATTLE_KEYS.waiting(userId), BATTLE_KEYS.matchupWithBotJob(userId)],
            [userId, marker, job?.id || ""]
        );
        notifyNoOpponent(userId, marker);
        return;
    }
    if (result[0] !== "MATCH") {
        throw new Error(`Unexpected bot matchmaking result: ${result[0]}`);
    }
    const [, botUserId, socketId, requesterProfileJson] = result;
    let restoreOnFailure = true;
    try {
        if (!mongoose.isValidObjectId(botUserId)) {
            await redis.srem(BATTLE_BOT_POOL_KEY, botUserId);
            await redisCall(
                ROLLBACK_MATCH_SCRIPT,
                [
                    BATTLE_KEYS.payload(battleId),
                    BATTLE_KEYS.inBattle(userId),
                    BATTLE_KEYS.inBattle(botUserId)
                ],
                [battleId]
            );
            restoreOnFailure = false;
            notifyNoOpponent(userId, marker);
            AppLogger.error("Configured battle bot ID is invalid", new Error("Invalid bot pool entry."), {
                component: "battle-matchmaking",
                botUserId
            });
            return;
        }
        const bot = await User.findOne({
            _id: botUserId,
            status: "ACTIVE"
        }).select("_id username tier avatar");
        if (!bot) {
            await redis.srem(BATTLE_BOT_POOL_KEY, botUserId);
            await redisCall(
                ROLLBACK_MATCH_SCRIPT,
                [
                    BATTLE_KEYS.payload(battleId),
                    BATTLE_KEYS.inBattle(userId),
                    BATTLE_KEYS.inBattle(botUserId)
                ],
                [battleId]
            );
            restoreOnFailure = false;
            notifyNoOpponent(userId, marker);
            AppLogger.error("Configured battle bot is missing or inactive", new Error("Invalid bot pool entry."), {
                component: "battle-matchmaking",
                botUserId
            });
            return;
        }
        const [questions, requesterProfile] = await Promise.all([
            getBattleQuestions(subjectCode, chapter),
            Promise.resolve(JSON.parse(requesterProfileJson))
        ]);
        const botProfile = {
            _id: bot._id.toString(),
            username: bot.username,
            tier: bot.tier,
            avatar_url: bot.avatar?.url || null
        };
        const players = [requesterProfile, botProfile];
        const state = createBattleState({
            battleId,
            subjectCode,
            chapter,
            questions,
            players,
            botUserId: botProfile._id,
            botCorrectQuestionIndexes: createBotAnswerPlan(questions.length),
            botChatProfile: createBotChatProfile()
        });
        await redis.set(
            BATTLE_KEYS.payload(battleId),
            JSON.stringify(state),
            "EX",
            BATTLE_TTL_SECONDS.BATTLE_STATE
        );
        await redis.sadd("battle:active:ids", battleId);
        const activated = await redisCall(
            ACTIVATE_MATCH_SCRIPT,
            [
                BATTLE_KEYS.inBattle(userId),
                BATTLE_KEYS.inBattle(botUserId),
                BATTLE_KEYS.cancelledBattle(battleId)
            ],
            [battleId, String(BATTLE_TTL_SECONDS.BATTLE_STATE)]
        );
        if (!activated) {
            throw new ApiError(409, "Bot battle reservation expired before it could start.");
        }
        await scheduleNextQuestion(
            battleId,
            -1,
            BATTLE_TTL_SECONDS.BATTLE_START_DELAY * 1000
        );
        if (await redis.exists(BATTLE_KEYS.cancelledBattle(battleId))) return;
        emitBattlePlayers(state, BATTLE_EVENTS.STARTING_BATTLE, (yourUserId) => ({
            battleId,
            yourUserId,
            requestId: yourUserId === userId ? result[4] || null : null,
            players: players.map((player) => ({
                userId: player._id,
                username: player.username,
                tier: player.tier,
                avatar_url: player.avatar_url,
                isBot: player._id === botProfile._id
            })),
            total_questions: state.total_questions
        }));
        restoreOnFailure = false;
        AppLogger.info("Battle matched with a configured bot", {
            component: "battle-matchmaking",
            userId,
            botUserId,
            battleId
        });
    } catch (error) {
        if (error.statusCode && error.statusCode < 500) {
            const wasCancelled = await redis.exists(BATTLE_KEYS.cancelledBattle(battleId));
            await redis.del(BATTLE_KEYS.payload(battleId));
            await redisCall(
                ROLLBACK_BOT_MATCH_SCRIPT,
                [
                    BATTLE_KEYS.inBattle(userId),
                    BATTLE_KEYS.inBattle(botUserId),
                    BATTLE_BOT_POOL_KEY
                ],
                [battleId, botUserId]
            );
            restoreOnFailure = false;
            if (!wasCancelled) {
                emitBattleRoomEvent(userId, BATTLE_EVENTS.BATTLE_ERROR, {
                    message: "Battle could not be started. Please try again."
                });
            }
            return;
        }
        if (restoreOnFailure) {
            await redis.del(BATTLE_KEYS.payload(battleId));
            const jobId = job?.id
                || `battle-bot-match-${userId}-${marker.slice(-36)}`;
            await redisCall(
                RESTORE_BOT_MATCH_SCRIPT,
                [
                    BATTLE_KEYS.inBattle(userId),
                    BATTLE_KEYS.inBattle(botUserId),
                    BATTLE_BOT_POOL_KEY,
                    BATTLE_KEYS.waiting(userId),
                    queueKey,
                    BATTLE_KEYS.matchupWithBotJob(userId),
                    BATTLE_KEYS.cancelRequest(userId, result[4] || ""),
                    BATTLE_KEYS.searchRequest(userId)
                ],
                [
                    battleId,
                    botUserId,
                    marker,
                    String(BATTLE_TTL_SECONDS.BATTLE_OPPONENT),
                    String(Date.now()),
                    userId,
                    jobId,
                    String(BATTLE_TTL_SECONDS.JOB_ID),
                    result[4] || ""
                ]
            );
            const attempts = Number(job?.opts?.attempts || 1);
            if (job && job.attemptsMade + 1 >= attempts) {
                const cleaned = await redisCall(
                    CLEAN_WAITING_SCRIPT,
                    [BATTLE_KEYS.waiting(userId), BATTLE_KEYS.matchupWithBotJob(userId)],
                    [userId, marker, jobId]
                );
                if (cleaned) {
                    emitBattleRoomEvent(userId, BATTLE_EVENTS.BATTLE_ERROR, {
                        message: "Matchmaking is temporarily unavailable. Please try again."
                    });
                }
                AppLogger.error("Bot matchmaking exhausted its retry attempts", error, {
                    component: "battle-matchmaking",
                    userId,
                    battleId,
                    attempts
                });
                return;
            }
        }
        throw error;
    }
};
export const finishNoOpponentSearch = async ({ userId, queueKey, marker } = {}) => {
    if (typeof userId !== "string" || typeof queueKey !== "string" || typeof marker !== "string") {
        throw new TypeError("Legacy no-opponent job payload is invalid.");
    }
    const finished = await redisCall(
        FINISH_NO_OPPONENT_SCRIPT,
        [
            BATTLE_KEYS.waiting(userId),
            BATTLE_KEYS.noOpponentJob(userId),
            queueKey
        ],
        [marker, userId]
    );
    if (finished) notifyNoOpponent(userId, marker);
};
```

## File: src/workers/handlers/battle/round.handler.js
```javascript
import { randomInt } from "node:crypto";
import { mainQueue } from "../../../queues/main.queue.js";
import { redis } from "../../../config/redis.js";
import { AppLogger } from "../../../utils/logger.js";
import {
    BATTLE_ANSWER_KEYS,
    BATTLE_EVENTS,
    BATTLE_TTL_SECONDS
} from "../../../modules/battle/battle.constants.js";
import { sanitizeQuestion } from "../../../modules/battle/battle.questions.js";
import {
    ADVANCE_BATTLE_ROUND_SCRIPT,
    BATTLE_KEYS,
    SUBMIT_BATTLE_ANSWER_SCRIPT,
    TIMEOUT_BATTLE_ROUND_SCRIPT,
    redisCall
} from "../../../modules/battle/battle.redis.js";
import {
    scheduleBattleFinalization,
    scheduleBotAnswer,
    scheduleBotProactiveChat,
    scheduleNextQuestion,
    scheduleRoundTimeout
} from "../../../modules/battle/battle.jobs.js";
import { recordBattleAnswer } from "../../../modules/battle/battle.answers.js";
import { emitBattlePlayers } from "./socketEmitter.js";
const getState = async (battleId) => {
    const raw = await redis.get(BATTLE_KEYS.payload(battleId));
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch (error) {
        AppLogger.error("Battle worker found corrupt Redis state", error, {
            component: "battle-rounds",
            battleId
        });
        throw error;
    }
};
const removeRoundTimeout = async (battleId, questionIndex) => {
    const jobId = `battle-timeout-${battleId}-${questionIndex}`;
    const job = await mainQueue.getJob(jobId);
    if (!job) return;
    const jobState = await job.getState();
    if (["delayed", "waiting", "waiting-children"].includes(jobState)) {
        await job.remove();
    }
};
export const advanceBattleQuestion = async ({ battleId, expectedIndex } = {}) => {
    if (typeof battleId !== "string" || !Number.isInteger(expectedIndex)) {
        throw new TypeError("Next-question job payload is invalid.");
    }
    const result = await redisCall(
        ADVANCE_BATTLE_ROUND_SCRIPT,
        [BATTLE_KEYS.payload(battleId)],
        [
            String(expectedIndex),
            String(BATTLE_TTL_SECONDS.BATTLE_STATE),
            String(BATTLE_TTL_SECONDS.ROUND_TIMEOUT)
        ]
    );
    if (result[0] === "MISSING" || result[0] === "STALE" || result[0] === "NOT_ACTIVE") return;
    if (result[0] === "CORRUPT") throw new Error(`Battle ${battleId} state is corrupted.`);
    if (result[0] === "WAITING") return;
    if (result[0] === "DONE") {
        await scheduleBattleFinalization(battleId);
        return;
    }
    if (!["OK", "REPLAY"].includes(result[0])) {
        throw new Error(`Unexpected next-question result: ${result[0]}`);
    }
    const state = JSON.parse(result[1]);
    const index = state.current_index;
    const question = state.questions[index];
    if (!question) throw new Error(`Question ${index} is missing from battle ${battleId}.`);
    await removeRoundTimeout(battleId, index - 1);
    await scheduleRoundTimeout(
        battleId,
        index,
        result[0] === "REPLAY"
            ? Math.max(0, Number(result[2]))
            : BATTLE_TTL_SECONDS.ROUND_TIMEOUT * 1000
    );
    if (state.isBot) {
        const delay = randomInt(
            BATTLE_TTL_SECONDS.BOT_ANSWER_MIN_DELAY,
            BATTLE_TTL_SECONDS.BOT_ANSWER_MAX_DELAY + 1
        );
        await scheduleBotAnswer(battleId, index, delay * 1000);
        if (state.bot_can_proactively_chat && index > 0) {
            const completedRound = index - 1;
            await scheduleBotProactiveChat(
                battleId,
                `round-result-${completedRound}`,
                "round_result",
                completedRound
            ).catch((error) => {
                AppLogger.error("Could not schedule bot round-result chat", error, {
                    component: "battle-bot-chat",
                    battleId,
                    roundIndex: completedRound
                });
            });
        }
        if (state.bot_can_proactively_chat && index === 0) {
            await scheduleBotProactiveChat(battleId, "opening", "greeting").catch((error) => {
                AppLogger.error("Could not schedule bot opening chat", error, {
                    component: "battle-bot-chat",
                    battleId
                });
            });
        } else if (state.bot_can_proactively_chat && index === 4) {
            await scheduleBotProactiveChat(battleId, "mid-game", "game_state").catch((error) => {
                AppLogger.error("Could not schedule bot mid-game chat", error, {
                    component: "battle-bot-chat",
                    battleId
                });
            });
        } else if (state.bot_can_proactively_chat && index === 8) {
            await scheduleBotProactiveChat(battleId, "final-question", "close_call").catch((error) => {
                AppLogger.error("Could not schedule bot final-question chat", error, {
                    component: "battle-bot-chat",
                    battleId
                });
            });
        }
    }
    emitBattlePlayers(state, BATTLE_EVENTS.NEXT_QUESTION, {
        battleId,
        index,
        question: sanitizeQuestion(question),
        timeout_seconds: BATTLE_TTL_SECONDS.ROUND_TIMEOUT
    });
};
export const timeoutBattleRound = async ({ battleId, questionIndex } = {}) => {
    if (typeof battleId !== "string" || !Number.isInteger(questionIndex)) {
        throw new TypeError("Round-timeout job payload is invalid.");
    }
    const result = await redisCall(
        TIMEOUT_BATTLE_ROUND_SCRIPT,
        [BATTLE_KEYS.payload(battleId)],
        [
            String(questionIndex),
            String(BATTLE_TTL_SECONDS.ROUND_TIMEOUT),
            String(BATTLE_TTL_SECONDS.BATTLE_STATE)
        ]
    );
    if (["MISSING", "STALE"].includes(result[0])) return;
    if (result[0] === "CORRUPT") throw new Error(`Battle ${battleId} state is corrupted.`);
    const state = await getState(battleId);
    if (!state) return;
    if (result[0] === "OK") {
        emitBattlePlayers(state, BATTLE_EVENTS.ROUND_TIMEOUT, {
            battleId,
            question_index: questionIndex,
            unanswered: JSON.parse(result[1])
        });
    } else if (result[0] !== "RESOLVED") {
        throw new Error(`Unexpected round-timeout result: ${result[0]}`);
    }
    await scheduleNextQuestion(
        battleId,
        questionIndex,
        result[0] === "RESOLVED"
            ? BATTLE_TTL_SECONDS.ROUND_TURN_DELAY * 1000
            : 0
    );
};
export const submitBotAnswer = async ({ battleId, questionIndex } = {}) => {
    if (typeof battleId !== "string" || !Number.isInteger(questionIndex)) {
        throw new TypeError("Bot-answer job payload is invalid.");
    }
    const state = await getState(battleId);
    if (!state?.isBot || state.current_index !== questionIndex || state.phase !== "active") return;
    const botUserId = state.botuserid;
    const question = state.questions[questionIndex];
    const validOptions = BATTLE_ANSWER_KEYS.slice(0, question?.options?.length || 0);
    if (validOptions.length !== BATTLE_ANSWER_KEYS.length) {
        throw new Error(`Bot question ${questionIndex} does not have four valid options.`);
    }
    const shouldAnswerCorrectly =
        state.bot_correct_question_indexes?.includes(questionIndex) === true;
    const wrongAnswers = validOptions.filter((option) => option !== question.answer);
    if (!shouldAnswerCorrectly && !wrongAnswers.length) {
        throw new Error(`Bot question ${questionIndex} has no incorrect option.`);
    }
    const answer = shouldAnswerCorrectly
        ? question.answer
        : wrongAnswers[randomInt(wrongAnswers.length)];
    let result;
    try {
        result = await recordBattleAnswer({
            battleId,
            userId: botUserId,
            questionIndex,
            answer
        });
    } catch (error) {
        if (error.statusCode === 409 || error.statusCode === 404) return;
        throw error;
    }
    if (result.answeredCount === result.playerCount) {
        await scheduleNextQuestion(
            battleId,
            questionIndex,
            BATTLE_TTL_SECONDS.ROUND_TURN_DELAY * 1000
        );
    }
    emitBattlePlayers(state, BATTLE_EVENTS.PLAYER_ANSWERED, (playerId) => ({
        userId: botUserId,
        question_index: questionIndex,
        correct: playerId !== botUserId ? result.correct : undefined
    }));
};
```

## File: src/workers/handlers/battle/socketEmitter.js
```javascript
import { Emitter } from "@socket.io/redis-emitter";
import Redis from "ioredis";
import { dbConfig } from "../../../config/env.js";
import { AppLogger } from "../../../utils/logger.js";
const ADAPTER_KEY = "socket.io";
const NAMESPACE = "/battle";
let redisClient;
let battleEmitter;
export const createBattleEmitter = (client) =>
    new Emitter(client, { key: ADAPTER_KEY }).of(NAMESPACE);
export const initializeBattleEmitter = async () => {
    if (battleEmitter) return;
    const client = new Redis(dbConfig.redis.url, {
        connectionName: "khelba-battle-emitter",
        connectTimeout: 5000,
        maxRetriesPerRequest: null,
        retryStrategy: (times) => Math.min(times * 100, 2000)
    });
    client.on("error", (error) => {
        AppLogger.error("Battle worker Socket.IO emitter Redis error", error, {
            component: "battle-socket-emitter"
        });
    });
    let timeout;
    try {
        await Promise.race([
            client.ping(),
            new Promise((_, reject) => {
                timeout = setTimeout(
                    () => reject(new Error("Battle worker Socket.IO emitter readiness timed out.")),
                    10000
                );
            })
        ]);
        redisClient = client;
        battleEmitter = createBattleEmitter(client);
    } catch (error) {
        client.disconnect();
        throw error;
    } finally {
        clearTimeout(timeout);
    }
};
export const emitBattleRoomEvent = (roomId, eventName, payload) => {
    if (!battleEmitter) {
        throw new Error("Battle worker Socket.IO emitter is not initialized.");
    }
    if (typeof roomId !== "string" || roomId.length === 0) {
        throw new TypeError("A battle room ID is required.");
    }
    if (typeof eventName !== "string" || eventName.length === 0) {
        throw new TypeError("A battle event name is required.");
    }
    return battleEmitter.to(roomId).emit(eventName, payload);
};
export const emitBattlePlayers = (state, eventName, payload) => {
    if (!state || !Array.isArray(state.players)) {
        throw new TypeError("Battle player list is missing.");
    }
    const recipients = state.players.filter((userId) =>
        !state.isBot || userId !== state.botuserid
    );
    for (const userId of recipients) {
        const recipientPayload = typeof payload === "function"
            ? payload(userId)
            : payload;
        emitBattleRoomEvent(userId, eventName, recipientPayload);
    }
};
export const closeBattleEmitter = async () => {
    const client = redisClient;
    redisClient = undefined;
    battleEmitter = undefined;
    if (client) await client.quit();
};
```

## File: src/workers/jobRegistry.js
```javascript
import { ApiError } from "../utils/ApiError.js";
import { GET_JOB_NAME } from "../constants/jobs.constants.js";
import { sendPasswordResetEmail, sendVerificationEmail } from "./handlers/email.handler.js";
import { BATTLE_JOBS } from "../modules/battle/battle.constants.js";
import { matchWithBot } from "./handlers/battle/matchmaking.handler.js";
import {
    advanceBattleQuestion,
    submitBotAnswer,
    timeoutBattleRound
} from "./handlers/battle/round.handler.js";
import { finalizeBattle, forfeitBattle } from "./handlers/battle/terminal.handler.js";
import { finishNoOpponentSearch } from "./handlers/battle/matchmaking.handler.js";
import { sendBotChat, startBotChat } from "./handlers/battle/bot-chat.handler.js";
// Central mapping where BullMQ job names link directly to operational methods
const REGISTRY = {
    [GET_JOB_NAME.sendPasswordResetEmail]: sendPasswordResetEmail,
    [GET_JOB_NAME.sendVerificationEmail]: sendVerificationEmail,
    [BATTLE_JOBS.MATCHUP_WITH_BOT]: matchWithBot,
    [BATTLE_JOBS.NO_OPPONENT_FOUND]: finishNoOpponentSearch,
    [BATTLE_JOBS.NEXT_QUESTION]: advanceBattleQuestion,
    [BATTLE_JOBS.ROUND_TIMEOUT]: timeoutBattleRound,
    [BATTLE_JOBS.BOT_SUBMIT_ANSWER]: submitBotAnswer,
    [BATTLE_JOBS.BOT_CHAT]: startBotChat,
    [BATTLE_JOBS.BOT_CHAT_SEND]: sendBotChat,
    [BATTLE_JOBS.FORFEIT_BATTLE]: forfeitBattle,
    [BATTLE_JOBS.FINALIZE_BATTLE]: finalizeBattle,
};
export const JobRegistry = {
    /**
     * Resolves and extracts a processor mapping matching the incoming job.name routing key.
     * @param {string} jobName 
     * @returns {Function}
     */
    getProcessor(jobName) {
        const processor = REGISTRY[jobName];
        if (!processor) {
            throw new ApiError(400, `No job processor registered for job name: ${jobName}`);
        }
        return processor;
    }
};
```

## File: src/workers/start.js
```javascript
process.env.PROCESS_TYPE = "job_worker";
await import("./worker.js");
```

## File: shutdownState.js
```javascript
export const shutdownState = {
    isShuttingDown: false
}
```

## File: src/config/metrics.js
```javascript
import { metrics } from "@opentelemetry/api";
let connectedBattleSockets = 0;
metrics
    .getMeter("khelba")
    .createObservableGauge("khelba_battle_socket_connections", {
        description: "Currently connected authenticated battle namespace sockets on this API instance."
    })
    .addCallback((result) => result.observe(connectedBattleSockets));
export const setBattleSocketConnections = (count) => {
    connectedBattleSockets = count;
};
// NEW: Getter for Admin Health Dashboard
export const getBattleSocketConnections = () => connectedBattleSockets;
```

## File: src/middlewares/error.middleware.js
```javascript
import { ZodError } from "zod";
import { ApiResponse } from "../utils/ApiResponse.js";
import { AppLogger } from "../utils/logger.js";
import { serverConfig } from "../config/env.js";
export const isMongoUnavailable = (error) =>
  [
    "MongooseServerSelectionError",
    "MongoServerSelectionError",
    "MongoNetworkError",
    "MongoNetworkTimeoutError",
    "MongoNotConnectedError",
    "MongoTopologyClosedError"
  ].includes(error?.name) ||
  (error?.name === "MongooseError" &&
    /buffering timed out|bufferCommands\s*=\s*false|before initial connection is complete/i.test(
      error?.message || ""
    ));
export const globalErrorHandler = async (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }
  let statusCode = error?.statusCode || error?.status || 500;
  let message = error?.message || "Internal Server Error";
  let structuredErrors;
  const errorName = error?.name;
  const errorCode = error?.code;
  const errorMessage = error?.message;
  const mongoUnavailable = isMongoUnavailable(error);
  const isRedisUnavailable =
    errorCode === "ECONNREFUSED" ||
    errorCode === "ETIMEDOUT" ||
    errorCode === "NR_CLOSED" ||
    /stream isn't writeable|redis.*connection.*closed|max retries per request/i.test(
      errorMessage || ""
    );
  if (mongoUnavailable) {
    statusCode = 503;
    message = "Database service is temporarily unavailable. Please try again.";
  }
  else if (isRedisUnavailable) {
    statusCode = 503;
    message = "A required service is temporarily unavailable. Please try again.";
  }
  else if (errorName === "VersionError") {
    statusCode = 409;
    message =
      "Resource state conflict encountered. The data was modified by a parallel process.";
  }
  else if (
    errorMessage === "Open" ||
    errorCode === "E_CIRCUIT_OPEN"
  ) {
    statusCode = 503;
    message =
      "Database resources are currently overloaded. Fast-failing via Circuit Breaker.";
  }
  else if (error instanceof ZodError) {
    statusCode = 400;
    message = "Validation Error";
    structuredErrors = {};
    for (const issue of error.issues) {
      structuredErrors[issue.path.join(".")] = issue.message;
    }
  }
  else if (errorCode === 11000) {
    statusCode = 400;
    const field =
      Object.keys(error.keyValue || {})[0] || "field";
    message = `An account/document with this ${field} already exists.`;
    structuredErrors = {
      [field]: `This ${field} is already in use.`
    };
  }
  else if (errorName === "CastError") {
    statusCode = 400;
    message = `Invalid format for resource identifier: ${error.value}`;
  }
  else if (
    error instanceof SyntaxError &&
    error.status === 400 &&
    "body" in error
  ) {
    statusCode = 400;
    message = "Malformed JSON payload format.";
  }
  else if (errorMessage?.toLowerCase().includes("jose")) {
    statusCode = 401;
    message = errorMessage.includes("expired")
      ? "Session expired. Please log in again."
      : "Invalid access token credentials.";
  }
  if (
    typeof statusCode !== "number" ||
    statusCode < 100 ||
    statusCode > 599
  ) {
    statusCode = 500;
  }
  const telemetryContext = {
    statusCode,
    path: req.path.replace(/\/(reset-password|verify-email)\/[^/]+/g, "/$1/[REDACTED]"),
    method: req.method,
    clientIp:
      req.ip || req.socket.remoteAddress,
    userId: req.user?._id,
    validationFields: structuredErrors
  };
  if (
    Array.isArray(error?.errors) &&
    error.errors.length > 0
  ) {
    telemetryContext.subErrors = error.errors.map(
      (err) => ({
        message: err.message,
        path: err.path
      })
    );
  }
  const severity = String(
    error?.severity ||
    (statusCode >= 500 ? "error" : "info")
  ).toLowerCase();
  switch (severity) {
    case "fatal":
      AppLogger.fatal(
        "Catastrophic system block triggered.",
        error,
        telemetryContext
      );
      break;
    case "error":
      AppLogger.error(
        "Unhandled server execution failure.",
        error,
        telemetryContext
      );
      break;
    case "warn":
      AppLogger.warn(
        "Operational warning encountered.",
        telemetryContext
      );
      break;
    default:
      AppLogger.info(
        "Operational request rejected.",
        telemetryContext
      );
  }
  return res.status(statusCode).json(
    new ApiResponse(
      statusCode,
      {
        success: false,
        status: statusCode,
        message,
        errors:
          structuredErrors ||
          (error?.errors?.length
            ? error.errors
            : undefined),
        stack:
          serverConfig.env === "development"
            ? error.stack
            : undefined
      },
      message
    )
  );
};
```

## File: src/models/auditLog.model.js
```javascript
import mongoose from "mongoose";
import { serverConfig } from "../config/env.js";
const auditLogSchema = new mongoose.Schema(
  {
    adminId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { 
      type: String, 
      required: true, 
      enum: [
        "USER_BANNED", "USER_ACTIVATED", "USER_RESTRICTED", 
        "ROLE_PROMOTED", "ROLE_DEMOTED", 
        "BADGE_MANUAL_SET", "BADGE_EVALUATION_TRIGGERED",
        "BADGE_CACHE_REVOKED", "DATABASE_CONNECTION_RETRY"
      ],
      index: true 
    },
    targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, default: null },
    userAgent: { type: String, default: null }
  },
  {
    timestamps: true,
    autoIndex: serverConfig.env !== "production"
  }
);
auditLogSchema.index({ createdAt: -1 });
export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
```

## File: src/models/cq.model.js
```javascript
import mongoose from "mongoose";
// UPDATED: Import the specific CQ connection
import { cqConnection } from "../config/db.js";
// Graceful fallback: If CQ DB is not configured, use the Main DB connection 
// to prevent startup crashes.
const connection = cqConnection || mongoose;
const { Schema } = mongoose;
const imageSchema = new Schema(
  {
    url: { type: String, default: null, trim: true },
    public_id: { type: String, default: null, trim: true }
  },
  { _id: false }
);
const verificationSchema = new Schema(
  {
    status: {
      type: String,
      enum: ["unverified", "verified", "flagged", "rejected"],
      default: "unverified",
      index: true
    },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },
    note: { type: String, default: null, trim: true }
  },
  { _id: false }
);
const questionSchema = new Schema(
  {
    // Original exam/source metadata.
    board: { type: String, default: null, trim: true, uppercase: true },
    college: { type: String, default: null, trim: true },
    year: { type: Number, default: null, min: 1900, max: 2200 },
    exam_session: { type: String, default: null, trim: true, uppercase: true },
    paper: { type: String, default: null, trim: true },
    exam_id: { type: String, default: null, trim: true },
    source_url: { type: String, default: null, trim: true },
    question_number: { type: String, required: true, trim: true },
    context: { type: String, default: null },
    questions: {
      type: [{ type: String, trim: true }],
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: "A CQ must contain at least one question/sub-question."
      }
    },
    has_image: { type: Boolean, default: false },
    image: { type: imageSchema, default: () => ({}) },
    subject_code: { type: String, required: true, trim: true, uppercase: true },
    subject_name: { type: String, default: null, trim: true },
    education_level: { type: String, enum: ["SSC", "HSC", "OTHER", null], default: null },
    chapter: { type: Number, required: true, min: 0 },
    answers: {
      type: Map,
      of: String,
      default: null
    },
    // Practice-pattern classification
    unique: { type: Boolean, default: false },
    most_frequent: { type: Boolean, default: false },
    practice_priority: {
      type: String,
      enum: [
        "most_frequent_unique",
        "unique",
        "additional_practice",
        "pending_review"
      ],
      default: "pending_review",
      index: true
    },
    practice_pattern_id: { type: String, default: null, trim: true },
    practice_pattern_label: { type: String, default: null, trim: true },
    practice_pattern_signature: { type: String, default: null, trim: true },
    practice_pattern_size: { type: Number, default: null, min: 1 },
    practice_representative_id: {
      type: Schema.Types.ObjectId,
      ref: "Cq",
      default: null
    },
    frequency_count: { type: Number, default: null, min: 0 },
    frequency_record_count: { type: Number, default: null, min: 0 },
    frequency_exam_count: { type: Number, default: null, min: 0 },
    frequency_rank: { type: Number, default: null, min: 1 },
    frequency_rate_percent: { type: Number, default: null, min: 0, max: 100 },
    frequency_basis: {
      type: String,
      enum: ["distinct_exam_papers", "cq_record_count", null],
      default: null
    },
    frequency_group_size: { type: Number, default: null, min: 1 },
    frequency_representative_id: {
      type: Schema.Types.ObjectId,
      ref: "Cq",
      default: null
    },
    frequency_topic: { type: String, default: null, trim: true },
    classification_status: {
      type: String,
      enum: ["pending", "complete", "incomplete"],
      default: "pending",
      index: true
    },
    classification_version: { type: String, default: null, trim: true },
    classified_at: { type: Date, default: null },
    // --- Verification tracking ---
    verification: {
      type: verificationSchema,
      default: () => ({})
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, flattenMaps: true },
    toObject: { virtuals: true, flattenMaps: true }
  }
);
questionSchema.pre("validate", function (next) {
  if (!this.exam_id && this.year && this.subject_code && (this.board || this.college)) {
    const source = this.board
      ? `BOARD:${String(this.board).trim().toUpperCase()}`
      : `COLLEGE:${String(this.college).trim()}`;
    const paper = this.paper ? String(this.paper).trim().toUpperCase() : "UNSPECIFIED_PAPER";
    const session = this.exam_session
      ? String(this.exam_session).trim().toUpperCase()
      : "UNSPECIFIED_SESSION";
    this.exam_id = [source, this.year, this.subject_code, paper, session].join("|");
  }
  next();
});
// PERFORMANCE INDEXES
questionSchema.index({ subject_code: 1, chapter: 1, _id: 1 });
questionSchema.index(
  { subject_code: 1, chapter: 1, frequency_rank: 1 },
  {
    name: "chapter_frequent_representatives",
    partialFilterExpression: { unique: true, most_frequent: true }
  }
);
questionSchema.index(
  { subject_code: 1, chapter: 1, _id: 1 },
  {
    name: "chapter_unique_representatives",
    partialFilterExpression: { unique: true }
  }
);
questionSchema.index(
  { subject_code: 1, chapter: 1, practice_priority: 1, _id: 1 },
  { name: "chapter_practice_priority" }
);
questionSchema.index(
  { exam_id: 1 },
  { name: "exam_paper_lookup", partialFilterExpression: { exam_id: { $type: "string" } } }
);
questionSchema.index({ board: 1, year: 1, subject_code: 1, paper: 1, exam_session: 1 });
questionSchema.index({ college: 1, year: 1, subject_code: 1, paper: 1, exam_session: 1 });
questionSchema.index({ subject_code: 1, year: 1, question_number: 1 });
questionSchema.index(
  { "verification.status": 1, subject_code: 1, chapter: 1 },
  { name: "unverified_cq_backlog", partialFilterExpression: { "verification.status": "unverified" } }
);
questionSchema.index(
  { questions: "text", context: "text" },
  {
    weights: { questions: 10, context: 3 },
    name: "CqTextSearch"
  }
);
// CRITICAL: Bind strictly to the CQ DB connection
export const Cq = connection.model("Cq", questionSchema);
```

## File: src/models/notification.model.js
```javascript
import mongoose from "mongoose";
import { serverConfig } from "../config/env.js";
const notificationSchema = new mongoose.Schema({
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    type: { type: String, required: true, maxlength: 48 },
    payload: { type: mongoose.Schema.Types.Mixed, default: {} },
    seen: { type: Boolean, default: false, index: true },
    seenAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now, index: true }
}, { versionKey: false, autoIndex: serverConfig.env !== "production" });
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, seen: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, type: 1, createdAt: -1 });
export const Notification = mongoose.model("Notification", notificationSchema);
```

## File: src/modules/academic/academic.controller.js
```javascript
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { AcademicService } from "./academic.service.js";
const userIdFrom = (request) => request.user?._id?.toString();
const send = (response, data, message) => response
    .status(200)
    .json(new ApiResponse(200, data, message));
export const AcademicController = {
    dashboardSummary: asyncHandler(async (req, res) => send(res, await AcademicService.dashboardSummary({
        userId: userIdFrom(req),
        subjectCodes: req.query.subject_codes
    }), "Dashboard report retrieved.")),
    remaining: asyncHandler(async (req, res) => send(res, await AcademicService.remaining({
        userId: userIdFrom(req),
        subjectCode: req.query.subject_code,
        chapter: req.query.chapter,
        limit: req.query.limit,
        cursor: req.query.cursor,
        randomize: req.query.randomize,
        excludeIds: req.query.exclude_ids
    }), "Remaining questions retrieved.")),
    allQuestions: asyncHandler(async (req, res) => send(res, await AcademicService.allQuestions({
        subjectCode: req.query.subject_code,
        chapter: req.query.chapter,
        limit: req.query.limit,
        cursor: req.query.cursor
    }), "Chapter questions retrieved.")),
    wrong: asyncHandler(async (req, res) => send(res, await AcademicService.wrong({
        userId: userIdFrom(req),
        subjectCode: req.query.subject_code,
        chapter: req.query.chapter,
        limit: req.query.limit,
        cursor: req.query.cursor,
        randomize: req.query.randomize,
        excludeIds: req.query.exclude_ids
    }), "Wrong answers retrieved.")),
    right: asyncHandler(async (req, res) => send(res, await AcademicService.right({
        userId: userIdFrom(req),
        subjectCode: req.query.subject_code,
        chapter: req.query.chapter,
        limit: req.query.limit,
        cursor: req.query.cursor,
        randomize: req.query.randomize,
        excludeIds: req.query.exclude_ids
    }), "Correct answers retrieved.")),
    report: asyncHandler(async (req, res) => send(res, await AcademicService.subjectReport({
        userId: userIdFrom(req),
        subjectCode: req.query.subject_code
    }), "Subject analytics retrieved.")),
    submit: asyncHandler(async (req, res) => send(res, await AcademicService.submitAnswers({
        userId: userIdFrom(req),
        subjectCode: req.body.subject_code,
        chapter: req.body.chapter,
        answers: req.body.answers
    }), "Answer batch recorded.")),
    markDone: asyncHandler(async (req, res) => send(res, await AcademicService.markDone({
        userId: userIdFrom(req),
        subjectCode: req.body.subject_code,
        chapter: req.body.chapter,
        questionIds: req.body.question_ids
    }), "Wrong questions marked as complete.")),
    restart: asyncHandler(async (req, res) => send(res, await AcademicService.restart({
        userId: userIdFrom(req),
        subjectCode: req.body.subject_code,
        chapters: req.body.chapters
    }), "Practice progress reset.")),
    // ==========================================
    //           CQ CONTROLLERS
    // ==========================================
    cqChapterSummary: asyncHandler(async (req, res) => send(res, await AcademicService.getCqChapterSummary({
        userId: userIdFrom(req),
        subjectCode: req.query.subject_code,
        chapter: req.query.chapter
    }), "CQ chapter summary retrieved.")),
    cqQuestions: asyncHandler(async (req, res) => send(res, await AcademicService.getCqQuestions({
        userId: userIdFrom(req),
        subjectCode: req.query.subject_code,
        chapter: req.query.chapter,
        topicId: req.query.topic_id,
        unique: req.query.unique,
        limit: req.query.limit,
        cursor: req.query.cursor
    }), "CQ questions retrieved.")),
    cqMarkDone: asyncHandler(async (req, res) => send(res, await AcademicService.markCqDone({
        userId: userIdFrom(req),
        subjectCode: req.body.subject_code,
        chapter: req.body.chapter,
        questionIds: req.body.question_ids
    }), "CQ questions marked as complete.")),
    cqResetProgress: asyncHandler(async (req, res) => send(res, await AcademicService.resetCqProgress({
        userId: userIdFrom(req),
        subjectCode: req.body.subject_code,
        chapter: req.body.chapter
    }), "CQ chapter progress reset."))
};
```

## File: src/modules/academic/academic.routes.js
```javascript
import { Router } from "express";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { AcademicController } from "./academic.controller.js";
import { AcademicValidator } from "./academic.validator.js";
export const academicRouter = Router();
academicRouter.use(authenticateUser);
// MCQ Routes
academicRouter.get("/remaining-questions", validate(AcademicValidator.remaining), AcademicController.remaining);
academicRouter.get("/chapter-questions", validate(AcademicValidator.allQuestions), AcademicController.allQuestions);
academicRouter.post("/submit-answer", validate(AcademicValidator.submit), AcademicController.submit);
academicRouter.get("/wrong-questions", validate(AcademicValidator.wrong), AcademicController.wrong);
academicRouter.get("/right-questions", validate(AcademicValidator.right), AcademicController.right);
academicRouter.post("/mark-as-done", validate(AcademicValidator.markDone), AcademicController.markDone);
academicRouter.delete("/delete", validate(AcademicValidator.restart), AcademicController.restart);
academicRouter.post("/reset", validate(AcademicValidator.restart), AcademicController.restart);
academicRouter.get("/report/summary", validate(AcademicValidator.summary), AcademicController.dashboardSummary);
academicRouter.get("/report", validate(AcademicValidator.report), AcademicController.report);
// ==========================================
//           CQ ROUTES
// ==========================================
academicRouter.get("/cq/chapter-summary", validate(AcademicValidator.cqChapterSummary), AcademicController.cqChapterSummary);
academicRouter.get("/cq/questions", validate(AcademicValidator.cqQuestions), AcademicController.cqQuestions);
academicRouter.post("/cq/mark-done", validate(AcademicValidator.cqMarkDone), AcademicController.cqMarkDone);
academicRouter.post("/cq/reset-progress", validate(AcademicValidator.cqResetProgress), AcademicController.cqResetProgress);
```

## File: src/modules/academic/academic.service.js
```javascript
import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { AcademicSubjectReport } from "../../models/academicSubjectReport.model.js";
import { Mcq } from "../../models/mcq.model.js";
import { Cq } from "../../models/cq.model.js";
import { ACADEMIC_ELIGIBLE_QUESTION_FILTER } from "./academic.constants.js";
import { StreakService } from "../../services/streak.service.js";
const UNCLASSIFIED_TOPIC_ID = "unclassified";
const UNCLASSIFIED_TOPIC_NAME = "Unclassified";
const questionProjection = [
    "_id", "board", "college", "year", "question_number", "context", "question",
    "options", "sub_statements", "sub_question", "has_image", "image",
    "subject_code", "chapter"
].join(" ");
const questionProjectionObject = Object.fromEntries(
    questionProjection.split(" ").map((field) => [field, 1])
);
const cqQuestionProjection = [
    "_id", "board", "college", "year", "question_number", "context",
    "questions", "has_image", "image", "subject_code", "chapter",
    "answers", "unique", "most_frequent", "practice_priority",
    "practice_pattern_id", "practice_pattern_label",
    "frequency_rank", "frequency_count"
].join(" ");
const roundPercent = (value) => Math.round(value * 100) / 100;
// ==========================================
//           STAT HELPERS (unchanged API)
// ==========================================
export const academicSummaryStats = (summary = {}) => {
    const totalQuestions = summary.total_questions || 0;
    const completedQuestions = summary.completed_questions || 0;
    const totalRightAnswer = summary.total_right_answer || 0;
    const totalWrongAnswer = summary.total_wrong_answer || 0;
    const totalAttempts = totalRightAnswer + totalWrongAnswer;
    return {
        total_questions: totalQuestions,
        completed_questions: completedQuestions,
        total_right_answer: totalRightAnswer,
        total_wrong_answer: totalWrongAnswer,
        total_attempts: totalAttempts,
        completion_percentage: totalQuestions
            ? roundPercent(Math.min(completedQuestions, totalQuestions) / totalQuestions * 100)
            : 0,
        accuracy: totalAttempts ? roundPercent(totalRightAnswer / totalAttempts * 100) : 0
    };
};
export const academicCqSummary = ({ subjectCodes = [], catalog = [], progress = [] }) => {
    const chaptersBySubject = new Map(
        subjectCodes.map((subjectCode) => [subjectCode, new Map()])
    );
    for (const chapter of catalog) {
        const subjectCode = chapter._id.subject_code;
        if (!chaptersBySubject.has(subjectCode)) chaptersBySubject.set(subjectCode, new Map());
        chaptersBySubject.get(subjectCode).set(chapter._id.chapter, {
            chapter: chapter._id.chapter,
            total_unique_questions: chapter.total_unique_questions,
            completed_unique_questions: 0
        });
    }
    for (const chapterProgress of progress) {
        const subjectCode = chapterProgress._id.subject_code;
        const subjectChapters = chaptersBySubject.get(subjectCode);
        const chapter = subjectChapters?.get(chapterProgress._id.chapter);
        if (chapter) {
            chapter.completed_unique_questions = Math.min(
                chapter.total_unique_questions,
                chapterProgress.completed_unique_questions
            );
        }
    }
    const subjects = [...chaptersBySubject.entries()].map(([subjectCode, chapterMap]) => {
        const chapters = [...chapterMap.values()]
            .sort((left, right) => left.chapter - right.chapter)
            .map((chapter) => ({
                ...chapter,
                completed: chapter.total_unique_questions > 0
                    && chapter.completed_unique_questions >= chapter.total_unique_questions
            }));
        return {
            subject_code: subjectCode,
            total_unique_questions: chapters.reduce((total, chapter) => total + chapter.total_unique_questions, 0),
            completed_unique_questions: chapters.reduce((total, chapter) => total + chapter.completed_unique_questions, 0),
            completed_chapters_count: chapters.filter((chapter) => chapter.completed).length,
            total_chapters_count: chapters.filter((chapter) => chapter.total_unique_questions > 0).length,
            chapters
        };
    });
    return {
        total_unique_questions: subjects.reduce((total, subject) => total + subject.total_unique_questions, 0),
        completed_unique_questions: subjects.reduce((total, subject) => total + subject.completed_unique_questions, 0),
        completed_chapters_count: subjects.reduce((total, subject) => total + subject.completed_chapters_count, 0),
        total_chapters_count: subjects.reduce((total, subject) => total + subject.total_chapters_count, 0),
        subjects
    };
};
export const chapterStats = (report, totalQuestions) => {
    const right = report?.right_pool?.length || 0;
    const wrong = report?.wrong_pool?.length || 0;
    const totalRightAnswer = report?.total_right_answer || 0;
    const totalWrongAnswer = report?.total_wrong_answer || 0;
    const totalAttempts = totalRightAnswer + totalWrongAnswer;
    return {
        total_questions: totalQuestions,
        completed_questions: right,
        wrong_questions: wrong,
        remaining_questions: Math.max(0, totalQuestions - right),
        completion_percentage: totalQuestions ? roundPercent(right / totalQuestions * 100) : 0,
        total_right_answer: totalRightAnswer,
        total_wrong_answer: totalWrongAnswer,
        total_attempts: totalAttempts,
        accuracy: totalAttempts ? roundPercent(totalRightAnswer / totalAttempts * 100) : 0
    };
};
// ==========================================
//           CQ SUMMARY HELPER
// ==========================================
const buildCqChapterSummary = (cqChapter) => {
    // 🚀 OPTIMIZATION: Avoid intermediate array allocations by iterating directly into the Set.
    // Previously, `.map(id => id.toString())` created a brand new array in memory for every single pool.
    const completedCqsSet = new Set();
    for (const id of (cqChapter.completed_cqs_pool || [])) completedCqsSet.add(id.toString());
    const completedUniqueCqsSet = new Set();
    for (const id of (cqChapter.completed_unique_cqs_pool || [])) completedUniqueCqsSet.add(id.toString());
    const topics = [];
    for (const [topicId, topic] of Object.entries(cqChapter.topics || {})) {
        const completedIds = new Set();
        for (const id of (topic.completed_questions_pool || [])) completedIds.add(id.toString());
        // 🚀 OPTIMIZATION: Count matches directly without allocating a new array for uniqueIds.
        // Previously, we mapped unique_question_ids to strings, then filtered them.
        let completedUniqueCount = 0;
        for (const id of (topic.unique_question_ids || [])) {
            if (completedIds.has(id.toString())) completedUniqueCount++;
        }
        topics.push({
            topic_id: topic.topic_id,
            topic_name: topic.topic_name,
            total_questions: topic.total_questions,
            total_unique_questions: topic.total_unique_questions,
            completed_questions_count: completedIds.size,
            completed_unique_questions_count: completedUniqueCount,
            remaining_questions: Math.max(0, topic.total_questions - completedIds.size),
            remaining_unique_questions: Math.max(0, topic.total_unique_questions - completedUniqueCount),
            frequency_rank: topic.frequency_rank,
            frequency_count: topic.frequency_count,
            most_frequent: topic.most_frequent
        });
    }
    topics.sort((a, b) => {
        if (a.frequency_rank !== b.frequency_rank) {
            if (a.frequency_rank === null) return 1;
            if (b.frequency_rank === null) return -1;
            return a.frequency_rank - b.frequency_rank;
        }
        return b.total_questions - a.total_questions;
    });
    return {
        chapter: cqChapter.chapter,
        total_cqs: cqChapter.total_cqs,
        total_unique_cqs: cqChapter.total_unique_cqs,
        completed_cqs_count: completedCqsSet.size,
        completed_unique_cqs_count: completedUniqueCqsSet.size,
        remaining_cqs: Math.max(0, cqChapter.total_cqs - completedCqsSet.size),
        remaining_unique_cqs: Math.max(0, cqChapter.total_unique_cqs - completedUniqueCqsSet.size),
        topics
    };
};
// ==========================================
//           CATALOG BUILDER (Questions DB)
// ==========================================
const buildSubjectCatalog = async (subjectCode) => {
    // 🚀 OPTIMIZATION: Reduced from 3 queries to 2. 
    // MongoDB now builds the unique ID arrays internally.
    const [mcqTotals, cqTopicTotals] = await Promise.all([
        Mcq.aggregate([
            { $match: { subject_code: subjectCode, ...ACADEMIC_ELIGIBLE_QUESTION_FILTER } },
            { $group: { _id: "$chapter", total_questions: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]),
        Cq.aggregate([
            { $match: { subject_code: subjectCode, ...ACADEMIC_ELIGIBLE_QUESTION_FILTER } },
            {
                $group: {
                    _id: {
                        chapter: "$chapter",
                        topic_id: { $ifNull: ["$practice_pattern_id", UNCLASSIFIED_TOPIC_ID] }
                    },
                    total_questions: { $sum: 1 },
                    total_unique_questions: {
                        $sum: { $cond: [{ $eq: ["$unique", true] }, 1, 0] }
                    },
                    topic_name: {
                        $first: { $ifNull: ["$practice_pattern_label", UNCLASSIFIED_TOPIC_NAME] }
                    },
                    frequency_rank: { $min: "$frequency_rank" },
                    frequency_count: { $max: "$frequency_count" },
                    most_frequent: {
                        $max: { $cond: [{ $eq: ["$most_frequent", true] }, true, false] }
                    },
                    // 🚀 NEW: Collect unique CQ IDs directly inside MongoDB's C++ engine
                    unique_question_ids: {
                        $push: {
                            $cond: [
                                { $eq: ["$unique", true] },
                                "$_id",
                                "$$REMOVE" // Skips pushing if the condition is false
                            ]
                        }
                    }
                }
            },
            { $sort: { "_id.chapter": 1, frequency_rank: 1, total_questions: -1 } }
        ])
    ]);
    const mcqChapters = mcqTotals.map(({ _id: chapter, total_questions }) => ({
        chapter,
        total_questions,
        right_pool: [],
        wrong_pool: [],
        wrong_answers: {},
        total_right_answer: 0,
        total_wrong_answer: 0
    }));
    const cqChapterMap = new Map();
    for (const row of cqTopicTotals) {
        const chapterNumber = row._id.chapter;
        const topicId = row._id.topic_id;
        if (!cqChapterMap.has(chapterNumber)) {
            cqChapterMap.set(chapterNumber, {
                chapter: chapterNumber,
                total_cqs: 0,
                total_unique_cqs: 0,
                unique_cqs_pool: [],
                completed_cqs_pool: [],
                completed_unique_cqs_pool: [],
                topics: {}
            });
        }
        const chapterEntry = cqChapterMap.get(chapterNumber);
        chapterEntry.total_cqs += row.total_questions;
        chapterEntry.total_unique_cqs += row.total_unique_questions;
        // 🚀 OPTIMIZATION: Directly append the pre-computed unique IDs from MongoDB
        const uniqueIds = row.unique_question_ids || [];
        if (uniqueIds.length > 0) {
            chapterEntry.unique_cqs_pool.push(...uniqueIds);
        }
        chapterEntry.topics[topicId] = {
            topic_id: topicId,
            topic_name: row.topic_name || UNCLASSIFIED_TOPIC_NAME,
            total_questions: row.total_questions,
            total_unique_questions: row.total_unique_questions,
            unique_question_ids: uniqueIds, // Directly from DB
            frequency_rank: Number.isFinite(row.frequency_rank) ? row.frequency_rank : null,
            frequency_count: Number.isFinite(row.frequency_count) ? row.frequency_count : null,
            most_frequent: row.most_frequent === true,
            completed_questions_pool: []
        };
    }
    const cqChapters = [...cqChapterMap.values()].sort((a, b) => a.chapter - b.chapter);
    return { mcq: { chapters: mcqChapters }, cq: { chapters: cqChapters } };
};
const mergeCatalogWithProgress = (catalog, existing) => {
    const existingMcq = new Map((existing?.mcq?.chapters || []).map((c) => [c.chapter, c]));
    for (const chapter of catalog.mcq.chapters) {
        const previous = existingMcq.get(chapter.chapter);
        if (!previous) continue;
        chapter.right_pool = previous.right_pool || [];
        chapter.wrong_pool = previous.wrong_pool || [];
        chapter.wrong_answers = previous.wrong_answers || {};
        chapter.total_right_answer = previous.total_right_answer || 0;
        chapter.total_wrong_answer = previous.total_wrong_answer || 0;
    }
    const existingCq = new Map((existing?.cq?.chapters || []).map((c) => [c.chapter, c]));
    for (const chapter of catalog.cq.chapters) {
        const previous = existingCq.get(chapter.chapter);
        if (!previous) continue;
        chapter.completed_cqs_pool = previous.completed_cqs_pool || [];
        chapter.completed_unique_cqs_pool = previous.completed_unique_cqs_pool || [];
        for (const [topicId, topic] of Object.entries(chapter.topics)) {
            const previousTopic = previous.topics?.[topicId];
            if (previousTopic) {
                topic.completed_questions_pool = previousTopic.completed_questions_pool || [];
            }
        }
    }
    return catalog;
};
// ==========================================
//           EAGER REPORT INITIALIZATION
// ==========================================
const ensureSubjectReport = async (userId, subjectCode, { asDocument = false } = {}) => {
    const filter = { user_id: userId, subject_code: subjectCode };
    const findReport = () => {
        const query = AcademicSubjectReport.findOne(filter);
        return asDocument ? query : query.lean();
    };
    const existing = await findReport();
    if (existing?.initialized_at) return existing;
    const catalog = await buildSubjectCatalog(subjectCode);
    if (!catalog.mcq.chapters.length && !catalog.cq.chapters.length) {
        throw new ApiError(404, "No academic questions are available for this subject.");
    }
    if (!existing) {
        try {
            await AcademicSubjectReport.updateOne(
                filter,
                { $setOnInsert: { ...filter, ...catalog, initialized_at: new Date() } },
                { upsert: true }
            );
        } catch (error) {
            if (error?.code !== 11000) throw error;
        }
    } else {
        const merged = mergeCatalogWithProgress(catalog, existing);
        await AcademicSubjectReport.updateOne(filter, {
            $set: { ...merged, initialized_at: new Date() }
        });
    }
    const report = await findReport();
    if (!report) throw new Error("Academic report initialization completed without a document.");
    return report;
};
export const ensureWrongAnswersMap = (mcqChapter) => {
    const wrongAnswers = mcqChapter.wrong_answers;
    if (wrongAnswers && typeof wrongAnswers.set === "function" && typeof wrongAnswers.delete === "function") {
        return wrongAnswers;
    }
    const entries = wrongAnswers instanceof Map
        ? [...wrongAnswers.entries()]
        : Object.entries(wrongAnswers || {});
    mcqChapter.wrong_answers = new Map(entries);
    return mcqChapter.wrong_answers;
};
const findMcqChapter = (report, chapter) =>
    (report?.mcq?.chapters || []).find((entry) => entry.chapter === chapter);
const requireMcqChapter = (report, subjectCode, chapter) => {
    const entry = findMcqChapter(report, chapter);
    if (!entry || !entry.total_questions) {
        throw new ApiError(404, "No practice questions are available for this subject and chapter.");
    }
    return {
        totalQuestions: entry.total_questions,
        chapterReport: entry,
        filter: { subject_code: subjectCode, chapter, ...ACADEMIC_ELIGIBLE_QUESTION_FILTER }
    };
};
const getCqChapterData = (report, chapter) =>
    (report?.cq?.chapters || []).find((entry) => entry.chapter === chapter);
const buildCqQueryFilter = ({ subjectCode, chapter, topicId, unique }) => {
    const filter = {
        subject_code: subjectCode,
        chapter,
        ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
    };
    if (topicId) {
        if (topicId === UNCLASSIFIED_TOPIC_ID) {
            filter.practice_pattern_id = null;
        } else {
            filter.practice_pattern_id = topicId;
        }
    }
    if (unique === true || unique === "true") {
        filter.unique = true;
    }
    return filter;
};
// ==========================================
//           MCQ PAGINATION
// ==========================================
const getPage = async ({ userId, subjectCode, chapter, limit, cursor, pool, randomize = false, excludeIds = [] }) => {
    const report = await ensureSubjectReport(userId, subjectCode);
    const { filter, totalQuestions, chapterReport } = requireMcqChapter(report, subjectCode, chapter);
    const rightPool = chapterReport.right_pool || [];
    const wrongPool = chapterReport.wrong_pool || [];
    const wrongAnswers = chapterReport.wrong_answers || {};
    const selectedPool = pool === "right" ? rightPool : pool === "wrong" ? wrongPool : null;
    const excludedIds = excludeIds.map((id) => new mongoose.Types.ObjectId(id));
    const idFilter = selectedPool ? { $in: selectedPool } : { $nin: rightPool };
    if (randomize && excludedIds.length) {
        if (idFilter.$in) idFilter.$nin = excludedIds;
        else idFilter.$nin = [...rightPool, ...excludedIds];
    }
    if (cursor) idFilter.$gt = new mongoose.Types.ObjectId(cursor);
    const pageLimit = pool === "wrong" && randomize ? wrongPool.length : limit;
    const projection = {
        ...questionProjectionObject,
        ...(pool === "right" || pool === "wrong" ? { answer: 1 } : {})
    };
    let questions;
    if (randomize && !cursor) {
        const sample = (ids, size) => size > 0
            ? Mcq.aggregate([
                { $match: { ...filter, _id: ids } },
                { $sample: { size } },
                { $project: projection }
            ])
            : Promise.resolve([]);
        questions = await sample(idFilter, pageLimit + 1);
        if (excludedIds.length && questions.length < pageLimit + 1) {
            const sampledIds = questions.map(({ _id }) => _id);
            const fallbackIds = pool === "wrong"
                ? { $in: wrongPool, $nin: sampledIds }
                : pool === "right"
                    ? { $in: rightPool, $nin: sampledIds }
                    : { $nin: [...rightPool, ...sampledIds] };
            const fallback = await sample(fallbackIds, pageLimit + 1 - questions.length);
            questions.push(...fallback);
        }
    } else {
        questions = await Mcq.find({ ...filter, _id: idFilter })
            .select(questionProjection + (pool === "right" || pool === "wrong" ? " answer" : ""))
            .sort({ _id: 1 }).limit(pageLimit + 1).lean();
    }
    const hasMore = !randomize && questions.length > pageLimit;
    const page = questions.slice(0, pageLimit).map((question) => {
        const id = question._id.toString();
        return {
            ...question,
            _id: id,
            ...(pool === "wrong" ? {
                selected_answer: wrongAnswers[id] || null,
                correct_answer: question.answer
            } : {})
        };
    });
    return {
        questions: page,
        next_cursor: hasMore ? page.at(-1)?._id || null : null,
        has_more: hasMore,
        progress: chapterStats(chapterReport, totalQuestions)
    };
};
const getAllQuestions = async ({ subjectCode, chapter, limit, cursor }) => {
    const filter = { subject_code: subjectCode, chapter, ...ACADEMIC_ELIGIBLE_QUESTION_FILTER };
    const query = cursor
        ? { ...filter, _id: { $gt: new mongoose.Types.ObjectId(cursor) } }
        : filter;
    const questions = await Mcq.find(query)
        .select(`${questionProjection} answer`)
        .sort({ _id: 1 })
        .limit(limit + 1)
        .lean();
    if (!cursor && questions.length === 0) {
        throw new ApiError(404, "No practice questions are available for this subject and chapter.");
    }
    const hasMore = questions.length > limit;
    const page = questions.slice(0, limit);
    return {
        questions: page.map((question) => ({ ...question, _id: question._id.toString() })),
        has_more: hasMore,
        next_cursor: hasMore ? page.at(-1)?._id?.toString() || null : null
    };
};
const getChapterReport = async (userId, subjectCode, chapter) => {
    const report = await ensureSubjectReport(userId, subjectCode);
    const { totalQuestions, chapterReport } = requireMcqChapter(report, subjectCode, chapter);
    return chapterStats(chapterReport, totalQuestions);
};
// ==========================================
//           MAIN SERVICE
// ==========================================
export const AcademicService = {
    async dashboardSummary({ userId, subjectCodes }) {
        const scopedToSubjects = Array.isArray(subjectCodes);
        const requestedSubjectCodes = scopedToSubjects ? [...new Set(subjectCodes)] : null;
        const userObjectId = new mongoose.Types.ObjectId(userId);
        const attemptedCondition = {
            $or: [
                { $gt: [{ $size: { $ifNull: ["$$c.right_pool", []] } }, 0] },
                { $gt: [{ $size: { $ifNull: ["$$c.wrong_pool", []] } }, 0] },
                { $gt: [{ $ifNull: ["$$c.total_right_answer", 0] }, 0] },
                { $gt: [{ $ifNull: ["$$c.total_wrong_answer", 0] }, 0] }
            ]
        };
        const progressPipeline = [
            {
                $match: {
                    user_id: userObjectId,
                    ...(scopedToSubjects ? { subject_code: { $in: requestedSubjectCodes } } : {})
                }
            },
            {
                $facet: {
                    mcq: [
                        {
                            $project: {
                                chapters: {
                                    $filter: {
                                        input: { $ifNull: ["$mcq.chapters", []] },
                                        as: "c",
                                        cond: scopedToSubjects ? true : attemptedCondition
                                    }
                                }
                            }
                        },
                        { $unwind: "$chapters" },
                        {
                            $group: {
                                _id: null,
                                total_questions: { $sum: { $ifNull: ["$chapters.total_questions", 0] } },
                                completed_questions: { $sum: { $size: { $ifNull: ["$chapters.right_pool", []] } } },
                                total_right_answer: { $sum: { $ifNull: ["$chapters.total_right_answer", 0] } },
                                total_wrong_answer: { $sum: { $ifNull: ["$chapters.total_wrong_answer", 0] } }
                            }
                        }
                    ],
                    cq: [
                        { $unwind: "$cq.chapters" },
                        {
                            $project: {
                                subject_code: 1,
                                chapter: "$cq.chapters.chapter",
                                completed_unique_questions: {
                                    $size: {
                                        $setIntersection: [
                                            { $ifNull: ["$cq.chapters.unique_cqs_pool", []] },
                                            { $ifNull: ["$cq.chapters.completed_unique_cqs_pool", []] }
                                        ]
                                    }
                                }
                            }
                        },
                        {
                            $group: {
                                _id: { subject_code: "$subject_code", chapter: "$chapter" },
                                completed_unique_questions: { $sum: "$completed_unique_questions" }
                            }
                        }
                    ],
                    subject_codes: [{ $group: { _id: "$subject_code" } }]
                }
            }
        ];
        const progressPromise = AcademicSubjectReport.aggregate(progressPipeline);
        const totalMcqQuestionsPromise = scopedToSubjects
            ? Mcq.countDocuments({
                subject_code: { $in: requestedSubjectCodes },
                ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
            })
            : Promise.resolve(null);
        const cqCatalogPromise = scopedToSubjects
            ? Cq.aggregate([
                {
                    $match: {
                        subject_code: { $in: requestedSubjectCodes },
                        unique: true,
                        ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
                    }
                },
                {
                    $group: {
                        _id: { subject_code: "$subject_code", chapter: "$chapter" },
                        total_unique_questions: { $sum: 1 }
                    }
                }
            ])
            : Promise.resolve(null);
        const [progressResult, totalMcqQuestions, initialCqCatalog] = await Promise.all([
            progressPromise,
            totalMcqQuestionsPromise,
            cqCatalogPromise
        ]);
        const progress = progressResult[0] || { mcq: [], cq: [], subject_codes: [] };
        const cqSubjectCodes = scopedToSubjects
            ? requestedSubjectCodes
            : progress.subject_codes.map(({ _id: subjectCode }) => subjectCode);
        const cqCatalog = initialCqCatalog || (cqSubjectCodes.length ? await Cq.aggregate([
            {
                $match: {
                    subject_code: { $in: cqSubjectCodes },
                    unique: true,
                    ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
                }
            },
            {
                $group: {
                    _id: { subject_code: "$subject_code", chapter: "$chapter" },
                    total_unique_questions: { $sum: 1 }
                }
            }
        ]) : []);
        const mcqProgress = progress.mcq[0] || {};
        const totalQuestions = scopedToSubjects
            ? totalMcqQuestions
            : mcqProgress.total_questions || 0;
        return {
            mcq: academicSummaryStats({
                total_questions: totalQuestions,
                completed_questions: mcqProgress.completed_questions || 0,
                total_right_answer: mcqProgress.total_right_answer || 0,
                total_wrong_answer: mcqProgress.total_wrong_answer || 0
            }),
            cq: academicCqSummary({
                subjectCodes: cqSubjectCodes,
                catalog: cqCatalog,
                progress: progress.cq
            })
        };
    },
    remaining: ({ userId, ...query }) => getPage({ userId, ...query }),
    allQuestions: (query) => getAllQuestions(query),
    wrong: ({ userId, ...query }) => getPage({ userId, ...query, pool: "wrong" }),
    right: ({ userId, ...query }) => getPage({ userId, ...query, pool: "right" }),
    async submitAnswers({ userId, subjectCode, chapter, answers }) {
        const report = await ensureSubjectReport(userId, subjectCode, { asDocument: true });
        const questionIds = answers.map(({ question_id }) => new mongoose.Types.ObjectId(question_id));
        const questions = await Mcq.find({
            subject_code: subjectCode,
            chapter,
            ...ACADEMIC_ELIGIBLE_QUESTION_FILTER,
            _id: { $in: questionIds }
        }).select("_id answer").lean();
        if (questions.length !== answers.length) {
            throw new ApiError(400, "One or more question IDs do not belong to this subject and chapter.");
        }
        const questionsById = new Map(questions.map((question) => [question._id.toString(), question.answer]));
        // FIX: Removed the redundant query below. We already have the 'report' from above!
        // OLD CODE: const report = await AcademicSubjectReport.findOne({ user_id: userId, subject_code: subjectCode });
        if (!report) throw new ApiError(404, "Academic report is unavailable for this subject.");
        const chapterIndex = report.mcq.chapters.findIndex((entry) => entry.chapter === chapter);
        if (chapterIndex === -1) {
            throw new ApiError(404, "No practice questions are available for this subject and chapter.");
        }
        const mcqChapter = report.mcq.chapters[chapterIndex];
        const wrongAnswers = ensureWrongAnswersMap(mcqChapter);
        for (const { question_id, answer } of answers) {
            const correct = questionsById.get(question_id).answer === answer;
            const qid = new mongoose.Types.ObjectId(question_id);
            if (correct) {
                if (!mcqChapter.right_pool.some((id) => id.toString() === question_id)) {
                    mcqChapter.right_pool.push(qid);
                }
                mcqChapter.wrong_pool = mcqChapter.wrong_pool.filter((id) => id.toString() !== question_id);
                wrongAnswers.delete(question_id);
                mcqChapter.total_right_answer += 1;
            } else {
                if (!mcqChapter.wrong_pool.some((id) => id.toString() === question_id)) {
                    mcqChapter.wrong_pool.push(qid);
                }
                mcqChapter.right_pool = mcqChapter.right_pool.filter((id) => id.toString() !== question_id);
                wrongAnswers.set(question_id, answer);
                mcqChapter.total_wrong_answer += 1;
            }
        }
        report.markModified(`mcq.chapters.${chapterIndex}`);
        await report.save();
        if (answers.length > 0) await StreakService.recordActivity(userId);
        return {
            results: answers.map(({ question_id, answer }) => ({
                question_id,
                selected_answer: answer,
                correct_answer: questionsById.get(question_id).answer,
                correct: questionsById.get(question_id).answer === answer
            })),
            progress: chapterStats(mcqChapter, mcqChapter.total_questions)
        };
    },
    async markDone({ userId, subjectCode, chapter, questionIds }) {
        const report = await AcademicSubjectReport.findOne({ user_id: userId, subject_code: subjectCode });
        const chapterIndex = report
            ? report.mcq.chapters.findIndex((entry) => entry.chapter === chapter)
            : -1;
        if (chapterIndex === -1) {
            return { marked_count: 0, progress: await getChapterReport(userId, subjectCode, chapter) };
        }
        const mcqChapter = report.mcq.chapters[chapterIndex];
        const requested = new Set(questionIds);
        const idsToMove = [];
        mcqChapter.wrong_pool = mcqChapter.wrong_pool.filter((id) => {
            const idStr = id.toString();
            if (!requested.has(idStr)) return true;
            idsToMove.push(id);
            mcqChapter.wrong_answers?.delete(idStr);
            return false;
        });
        for (const id of idsToMove) {
            if (!mcqChapter.right_pool.some((existing) => existing.toString() === id.toString())) {
                mcqChapter.right_pool.push(id);
            }
        }
        if (idsToMove.length > 0) {
            report.markModified(`mcq.chapters.${chapterIndex}`);
            await report.save();
        }
        return {
            marked_count: idsToMove.length,
            progress: await getChapterReport(userId, subjectCode, chapter)
        };
    },
    async restart({ userId, subjectCode, chapters }) {
        const report = await AcademicSubjectReport.findOne({ user_id: userId, subject_code: subjectCode });
        if (!report) return { reset_chapters: chapters, deleted_chapters: 0 };
        const targets = new Set(chapters);
        let resetCount = 0;
        report.mcq.chapters.forEach((entry, index) => {
            if (!targets.has(entry.chapter)) return;
            entry.right_pool = [];
            entry.wrong_pool = [];
            entry.wrong_answers = new Map();
            entry.total_right_answer = 0;
            entry.total_wrong_answer = 0;
            resetCount += 1;
            report.markModified(`mcq.chapters.${index}`);
        });
        if (resetCount > 0) await report.save();
        return { reset_chapters: chapters, deleted_chapters: resetCount };
    },
    async submitAnswers({ userId, subjectCode, chapter, answers }) {
        // 🚀 OPTIMIZATION: Fetch as lean document. We no longer need the heavy Mongoose document instance.
        const report = await ensureSubjectReport(userId, subjectCode);
        const chapterExists = report.mcq.chapters.some((entry) => entry.chapter === chapter);
        if (!chapterExists) {
            throw new ApiError(404, "No practice questions are available for this subject and chapter.");
        }
        const questionIds = answers.map(({ question_id }) => new mongoose.Types.ObjectId(question_id));
        const questions = await Mcq.find({
            subject_code: subjectCode,
            chapter,
            ...ACADEMIC_ELIGIBLE_QUESTION_FILTER,
            _id: { $in: questionIds }
        }).select("_id answer").lean();
        if (questions.length !== answers.length) {
            throw new ApiError(400, "One or more question IDs do not belong to this subject and chapter.");
        }
        const questionsById = new Map(questions.map((question) => [question._id.toString(), question.answer]));
        // 🚀 OPTIMIZATION: Build atomic update operators instead of mutating a massive JS object.
        const rightToAdd = [];
        const wrongToAdd = [];
        const rightToPull = [];
        const wrongToPull = [];
        const wrongAnswersToSet = {};
        const wrongAnswersToUnset = {};
        let incRight = 0;
        let incWrong = 0;
        for (const { question_id, answer } of answers) {
            const correct = questionsById.get(question_id).answer === answer;
            const qid = new mongoose.Types.ObjectId(question_id);
            if (correct) {
                rightToAdd.push(qid);
                wrongToPull.push(qid);
                wrongAnswersToUnset[`wrong_answers.${question_id}`] = "";
                incRight += 1; // Preserves original logic: increments even if already in pool
            } else {
                wrongToAdd.push(qid);
                rightToPull.push(qid);
                wrongAnswersToSet[`wrong_answers.${question_id}`] = answer;
                incWrong += 1; // Preserves original logic: increments even if already in pool
            }
        }
        const updatePayload = {};
        if (rightToAdd.length) updatePayload.$addToSet = { "mcq.chapters.$[c].right_pool": { $each: rightToAdd } };
        if (wrongToAdd.length) {
            updatePayload.$addToSet = updatePayload.$addToSet || {};
            updatePayload.$addToSet["mcq.chapters.$[c].wrong_pool"] = { $each: wrongToAdd };
        }
        if (rightToPull.length) updatePayload.$pull = { "mcq.chapters.$[c].right_pool": { $in: rightToPull } };
        if (wrongToPull.length) {
            updatePayload.$pull = updatePayload.$pull || {};
            updatePayload.$pull["mcq.chapters.$[c].wrong_pool"] = { $in: wrongToPull };
        }
        if (Object.keys(wrongAnswersToSet).length) {
            updatePayload.$set = updatePayload.$set || {};
            for (const [key, val] of Object.entries(wrongAnswersToSet)) {
                updatePayload.$set[`mcq.chapters.$[c].${key}`] = val;
            }
        }
        if (Object.keys(wrongAnswersToUnset).length) {
            updatePayload.$unset = updatePayload.$unset || {};
            for (const key of Object.keys(wrongAnswersToUnset)) {
                updatePayload.$unset[`mcq.chapters.$[c].${key}`] = "";
            }
        }
        if (incRight > 0) updatePayload.$inc = { "mcq.chapters.$[c].total_right_answer": incRight };
        if (incWrong > 0) {
            updatePayload.$inc = updatePayload.$inc || {};
            updatePayload.$inc["mcq.chapters.$[c].total_wrong_answer"] = incWrong;
        }
        // 🚀 OPTIMIZATION: Single atomic network trip to MongoDB. No Node.js serialization bloat.
        await AcademicSubjectReport.updateOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            updatePayload,
            { arrayFilters: [{ "c.chapter": chapter }] }
        );
        if (answers.length > 0) await StreakService.recordActivity(userId);
        // Fetch only the specific updated chapter to calculate progress (Lightweight projection)
        const updatedReport = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            { "mcq.chapters.$": 1 }
        ).lean();
        const updatedChapter = updatedReport?.mcq?.chapters?.[0];
        if (!updatedChapter) {
            throw new ApiError(404, "Academic report chapter not found after update.");
        }
        return {
            results: answers.map(({ question_id, answer }) => ({
                question_id,
                selected_answer: answer,
                correct_answer: questionsById.get(question_id).answer,
                correct: questionsById.get(question_id).answer === answer
            })),
            progress: chapterStats(updatedChapter, updatedChapter.total_questions)
        };
    },
    async markDone({ userId, subjectCode, chapter, questionIds }) {
        // 🚀 OPTIMIZATION: Fetch ONLY the specific chapter's arrays to calculate the exact moved count.
        // This prevents loading the massive 5MB+ document into RAM while preserving exact business logic.
        const report = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            { "mcq.chapters.$": 1 }
        ).lean();
        const chapterData = report?.mcq?.chapters?.[0];
        if (!chapterData) {
            return { marked_count: 0, progress: await getChapterReport(userId, subjectCode, chapter) };
        }
        // Calculate exact IDs that are actually in the wrong_pool (Edge case: ignores IDs already in right_pool)
        const wrongPoolIds = new Set((chapterData.wrong_pool || []).map(id => id.toString()));
        const idsToActuallyMove = questionIds.filter(id => wrongPoolIds.has(id));
        const actualMovedCount = idsToActuallyMove.length;
        if (actualMovedCount === 0) {
            return { marked_count: 0, progress: await getChapterReport(userId, subjectCode, chapter) };
        }
        const objectIdsToMove = idsToActuallyMove.map((id) => new mongoose.Types.ObjectId(id));
        // 🚀 OPTIMIZATION: Atomic array manipulation and Map key removal.
        const updatePayload = {
            $addToSet: { "mcq.chapters.$[c].right_pool": { $each: objectIdsToMove } },
            $pull: { "mcq.chapters.$[c].wrong_pool": { $in: objectIdsToMove } }
        };
        const wrongAnswersToUnset = {};
        for (const qid of idsToActuallyMove) {
            wrongAnswersToUnset[`mcq.chapters.$[c].wrong_answers.${qid}`] = "";
        }
        if (Object.keys(wrongAnswersToUnset).length > 0) {
            updatePayload.$unset = wrongAnswersToUnset;
        }
        await AcademicSubjectReport.updateOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            updatePayload,
            { arrayFilters: [{ "c.chapter": chapter }] }
        );
        // Fetch only the specific updated chapter to calculate progress
        const updatedReport = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "mcq.chapters.chapter": chapter },
            { "mcq.chapters.$": 1 }
        ).lean();
        const updatedChapter = updatedReport?.mcq?.chapters?.[0];
        return {
            marked_count: actualMovedCount, // 🎯 PERFECT SEMANTIC MATCH: Only counts IDs actually moved from wrong_pool
            progress: updatedChapter ? chapterStats(updatedChapter, updatedChapter.total_questions) : await getChapterReport(userId, subjectCode, chapter)
        };
    },
    async restart({ userId, subjectCode, chapters }) {
        // 🚀 OPTIMIZATION: Fetch ONLY chapter numbers to verify existence. Zero array bloat.
        const report = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode },
            { "mcq.chapters.chapter": 1 }
        ).lean();
        if (!report) return { reset_chapters: chapters, deleted_chapters: 0 };
        const existingChapters = new Set(report.mcq.chapters.map(c => c.chapter));
        const validChapters = chapters.filter(ch => existingChapters.has(ch));
        if (validChapters.length === 0) {
            return { reset_chapters: chapters, deleted_chapters: 0 };
        }
        // 🚀 OPTIMIZATION: Reset multiple chapters in a single atomic DB operation.
        const updatePayload = {
            $set: {
                "mcq.chapters.$[c].right_pool": [],
                "mcq.chapters.$[c].wrong_pool": [],
                "mcq.chapters.$[c].total_right_answer": 0,
                "mcq.chapters.$[c].total_wrong_answer": 0,
                "mcq.chapters.$[c].wrong_answers": {} // Resets the Map to an empty object
            }
        };
        await AcademicSubjectReport.updateOne(
            { user_id: userId, subject_code: subjectCode },
            updatePayload,
            { arrayFilters: [{ "c.chapter": { $in: validChapters } }] }
        );
        return { reset_chapters: chapters, deleted_chapters: validChapters.length };
    },
    async subjectReport({ userId, subjectCode }) {
        const report = await ensureSubjectReport(userId, subjectCode);
        // ==========================================
        // MCQ PROCESSING
        // ==========================================
        const mcqChapters = [...(report.mcq?.chapters || [])].sort((a, b) => a.chapter - b.chapter);
        const mcqChapterStats = mcqChapters.map((entry) => ({
            chapter: entry.chapter,
            ...chapterStats(entry, entry.total_questions)
        }));
        const mcqTotals = mcqChapterStats.reduce((summary, item) => {
            summary.total_questions += item.total_questions;
            summary.completed_questions += item.completed_questions;
            summary.wrong_questions += item.wrong_questions;
            summary.remaining_questions += item.remaining_questions;
            summary.total_right_answer += item.total_right_answer;
            summary.total_wrong_answer += item.total_wrong_answer;
            summary.total_attempts += item.total_attempts;
            return summary;
        }, {
            total_questions: 0,
            completed_questions: 0,
            wrong_questions: 0,
            remaining_questions: 0,
            total_right_answer: 0,
            total_wrong_answer: 0,
            total_attempts: 0
        });
        mcqTotals.completion_percentage = mcqTotals.total_questions
            ? roundPercent(mcqTotals.completed_questions / mcqTotals.total_questions * 100) : 0;
        mcqTotals.accuracy = mcqTotals.total_attempts
            ? roundPercent(mcqTotals.total_right_answer / mcqTotals.total_attempts * 100) : 0;
        // ==========================================
        // CQ PROCESSING
        // ==========================================
        const cqChapters = [...(report.cq?.chapters || [])].sort((a, b) => a.chapter - b.chapter);
        // 🚀 OPTIMIZATION: Reuse the highly optimized helper instead of duplicating 40 lines of logic.
        // This automatically applies the zero-allocation loop optimizations to the main report endpoint.
        const cqChapterStats = cqChapters.map(buildCqChapterSummary);
        const cqTotals = cqChapterStats.reduce((summary, item) => {
            summary.total_cqs += item.total_cqs;
            summary.total_unique_cqs += item.total_unique_cqs;
            summary.completed_cqs_count += item.completed_cqs_count;
            summary.completed_unique_cqs_count += item.completed_unique_cqs_count;
            summary.remaining_cqs += item.remaining_cqs;
            summary.remaining_unique_cqs += item.remaining_unique_cqs;
            return summary;
        }, {
            total_cqs: 0,
            total_unique_cqs: 0,
            completed_cqs_count: 0,
            completed_unique_cqs_count: 0,
            remaining_cqs: 0,
            remaining_unique_cqs: 0
        });
        // ==========================================
        // VALIDATION & RESPONSE
        // ==========================================
        if (!mcqChapters.length && !cqChapters.length) {
            throw new ApiError(404, "No academic questions are available for this subject.");
        }
        return {
            subject_code: subjectCode,
            mcq: {
                chapters: mcqChapterStats,
                totals: mcqTotals
            },
            cq: {
                chapters: cqChapterStats,
                totals: cqTotals
            }
        };
    },
    // ==========================================
    //           CQ: CHAPTER SUMMARY
    // ==========================================
    async getCqChapterSummary({ userId, subjectCode, chapter }) {
        const report = await ensureSubjectReport(userId, subjectCode);
        const cqChapter = getCqChapterData(report, chapter);
        if (!cqChapter) {
            throw new ApiError(404, "No CQ practice questions are available for this subject and chapter.");
        }
        return buildCqChapterSummary(cqChapter);
    },
    // ==========================================
    //           CQ: QUESTIONS FETCHING
    // ==========================================
    async getCqQuestions({ userId, subjectCode, chapter, topicId, unique, limit, cursor }) {
        const filter = buildCqQueryFilter({ subjectCode, chapter, topicId, unique });
        const query = cursor
            ? { ...filter, _id: { $gt: new mongoose.Types.ObjectId(cursor) } }
            : filter;
        const [questions, progressReport] = await Promise.all([
            Cq.find(query)
                .select(cqQuestionProjection)
                .sort({ _id: 1 })
                .limit(limit + 1)
                .lean(),
            AcademicSubjectReport.findOne({
                user_id: userId,
                subject_code: subjectCode,
                "cq.chapters.chapter": chapter
            })
                .select({ "cq.chapters.$": 1 })
                .lean()
        ]);
        if (!cursor && questions.length === 0) {
            throw new ApiError(404, "No CQ practice questions are available for the specified criteria.");
        }
        const progressChapter = progressReport?.cq?.chapters?.[0];
        const progressTopics = progressChapter?.topics instanceof Map
            ? [...progressChapter.topics.values()]
            : Object.values(progressChapter?.topics || {});
        const completedIds = new Set([
            ...(progressChapter?.completed_cqs_pool || []),
            ...(progressChapter?.completed_unique_cqs_pool || []),
            ...progressTopics.flatMap((topic) => topic.completed_questions_pool || [])
        ].map((id) => id.toString()));
        const hasMore = questions.length > limit;
        const page = questions.slice(0, limit);
        return {
            questions: page.map((q) => ({
                ...q,
                _id: q._id.toString(),
                completed: completedIds.has(q._id.toString()),
                answers: q.answers instanceof Map ? Object.fromEntries(q.answers) : q.answers
            })),
            has_more: hasMore,
            next_cursor: hasMore ? page.at(-1)?._id?.toString() || null : null
        };
    },
    // ==========================================
    //           CQ: MARK AS DONE
    // ==========================================
    async markCqDone({ userId, subjectCode, chapter, questionIds }) {
        const report = await AcademicSubjectReport.findOne({
            user_id: userId,
            subject_code: subjectCode,
            "cq.chapters.chapter": chapter
        }).select({ "cq.chapters.$": 1 });
        if (!report) {
            throw new ApiError(404, "Academic report not found for this subject.");
        }
        const objectIds = questionIds.map((id) => new mongoose.Types.ObjectId(id));
        const questions = await Cq.find({
            _id: { $in: objectIds },
            subject_code: subjectCode,
            chapter: chapter,
            ...ACADEMIC_ELIGIBLE_QUESTION_FILTER
        }).select("_id unique practice_pattern_id").lean();
        if (questions.length !== questionIds.length) {
            throw new ApiError(400, "One or more question IDs do not belong to this subject and chapter.");
        }
        const completedByTopic = new Map();
        const completedUniqueIds = [];
        for (const q of questions) {
            const topicId = q.practice_pattern_id || UNCLASSIFIED_TOPIC_ID;
            if (!completedByTopic.has(topicId)) completedByTopic.set(topicId, []);
            completedByTopic.get(topicId).push(q._id);
            if (q.unique) completedUniqueIds.push(q._id);
        }
        const addToSet = {
            "cq.chapters.$[chapter].completed_cqs_pool": { $each: questions.map((q) => q._id) }
        };
        if (completedUniqueIds.length) {
            addToSet["cq.chapters.$[chapter].completed_unique_cqs_pool"] = { $each: completedUniqueIds };
        }
        for (const [topicId, ids] of completedByTopic) {
            addToSet[`cq.chapters.$[chapter].topics.${topicId}.completed_questions_pool`] = { $each: ids };
        }
        const updateResult = await AcademicSubjectReport.updateOne(
            { user_id: userId, subject_code: subjectCode, "cq.chapters.chapter": chapter },
            { $addToSet: addToSet },
            { arrayFilters: [{ "chapter.chapter": chapter }] }
        );
        if (updateResult.matchedCount !== 1) {
            throw new ApiError(404, "CQ chapter progress could not be saved.");
        }
        const updatedReport = await AcademicSubjectReport.findOne({
            user_id: userId,
            subject_code: subjectCode,
            "cq.chapters.chapter": chapter
        }).select({ "cq.chapters.$": 1 }).lean();
        const updatedChapter = updatedReport?.cq?.chapters?.[0];
        if (!updatedChapter) {
            throw new Error("CQ progress was saved but could not be reloaded.");
        }
        const persistedIds = new Set((updatedChapter.completed_cqs_pool || []).map((id) => id.toString()));
        if (questions.some((question) => !persistedIds.has(question._id.toString()))) {
            throw new Error("CQ progress update did not persist every requested question.");
        }
        return buildCqChapterSummary(updatedChapter);
    },
    async resetCqProgress({ userId, subjectCode, chapter }) {
        // 🚀 OPTIMIZATION: Fetch ONLY the specific chapter to check for progress.
        const report = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "cq.chapters.chapter": chapter },
            { "cq.chapters.$": 1 }
        ).lean();
        if (!report) {
            throw new ApiError(404, "Academic report not found for this subject.");
        }
        const cqChapter = report.cq.chapters[0];
        if (!cqChapter) {
            throw new ApiError(404, "No CQ practice questions are available for this subject and chapter.");
        }
        const topics = cqChapter.topics instanceof Map
            ? [...cqChapter.topics.values()]
            : Object.values(cqChapter.topics || {});
        const hasProgress = (cqChapter.completed_cqs_pool || []).length > 0
            || (cqChapter.completed_unique_cqs_pool || []).length > 0
            || topics.some((topic) => (topic.completed_questions_pool || []).length > 0);
        if (!hasProgress) {
            return buildCqChapterSummary(cqChapter);
        }
        // 🚀 OPTIMIZATION: Atomic reset. Zero Node.js serialization bloat.
        const updatePayload = {
            $set: {
                "cq.chapters.$[c].completed_cqs_pool": [],
                "cq.chapters.$[c].completed_unique_cqs_pool": []
            }
        };
        // Reset each topic's completed_questions_pool
        for (const topic of topics) {
            if ((topic.completed_questions_pool || []).length > 0) {
                updatePayload.$set[`cq.chapters.$[c].topics.${topic.topic_id}.completed_questions_pool`] = [];
            }
        }
        await AcademicSubjectReport.updateOne(
            { user_id: userId, subject_code: subjectCode, "cq.chapters.chapter": chapter },
            updatePayload,
            { arrayFilters: [{ "c.chapter": chapter }] }
        );
        // Fetch the updated chapter to return the summary
        const updatedReport = await AcademicSubjectReport.findOne(
            { user_id: userId, subject_code: subjectCode, "cq.chapters.chapter": chapter },
            { "cq.chapters.$": 1 }
        ).lean();
        return buildCqChapterSummary(updatedReport.cq.chapters[0]);
    },
};
```

## File: src/modules/academic/academic.validator.js
```javascript
import { z } from "zod";
import {
    ACADEMIC_ANSWER_KEYS,
    ACADEMIC_LIMITS
} from "./academic.constants.js";
const subjectCode = z.string().trim().min(1).max(ACADEMIC_LIMITS.SUBJECT_CODE_MAX_LENGTH);
const subjectCodes = z.string().trim().min(1).max(2048)
    .transform((codes) => [...new Set(codes.split(",").map((code) => code.trim()))])
    .pipe(z.array(subjectCode).min(1).max(50));
const chapter = z.coerce.number().int().positive();
const questionId = z.string().regex(
    new RegExp(`^[a-f\\d]{${ACADEMIC_LIMITS.MAX_QUESTION_ID_LENGTH}}$`, "i"),
    "Question ID must be a MongoDB ObjectId."
);
const excludedQuestionIds = z.string().trim().min(1).max(4096)
    .transform((ids) => [...new Set(ids.split(",").map((id) => id.trim()))])
    .pipe(z.array(questionId).max(100));
const uniqueQuestionIds = (items) => new Set(items).size === items.length;
const pageQuery = z.object({
    subject_code: subjectCode,
    chapter,
    limit: z.coerce.number().int().positive().max(ACADEMIC_LIMITS.MAX_PAGE_SIZE)
        .default(ACADEMIC_LIMITS.DEFAULT_PAGE_SIZE),
    cursor: questionId.optional(),
    randomize: z.enum(["true", "false"]).transform((value) => value === "true").default(false),
    exclude_ids: excludedQuestionIds.optional()
}).refine(({ randomize, cursor }) => !randomize || !cursor, {
    path: ["cursor"],
    message: "Randomized question requests cannot use cursor pagination."
});
const chapterQuery = z.object({ subject_code: subjectCode, chapter });
const chapterPageQuery = chapterQuery.extend({
    limit: z.coerce.number().int().positive().max(ACADEMIC_LIMITS.MAX_CHAPTER_READ_PAGE_SIZE)
        .default(ACADEMIC_LIMITS.CHAPTER_READ_PAGE_SIZE),
    cursor: questionId.optional()
});
const topicId = z.string().trim().min(1).max(64);
const cqChapterSummaryQuery = z.object({
    subject_code: subjectCode,
    chapter
});
const cqChapterBody = z.object({
    subject_code: subjectCode,
    chapter
});
const cqQuestionsQuery = z.object({
    subject_code: subjectCode,
    chapter,
    topic_id: topicId.optional(),
    unique: z.enum(["true", "false"]).transform((value) => value === "true").default("false"),
    limit: z.coerce.number().int().positive().max(ACADEMIC_LIMITS.MAX_CHAPTER_READ_PAGE_SIZE)
        .default(ACADEMIC_LIMITS.CHAPTER_READ_PAGE_SIZE),
    cursor: questionId.optional()
});
const cqMarkDoneBody = z.object({
    subject_code: subjectCode,
    chapter,
    question_ids: z.array(questionId).min(1).max(ACADEMIC_LIMITS.MAX_BATCH_SIZE)
        .refine(uniqueQuestionIds, { message: "Question IDs must be unique." })
});
export const AcademicValidator = {
    summary: z.object({
        body: z.object({}),
        query: z.object({ subject_codes: subjectCodes.optional() }),
        params: z.object({})
    }),
    remaining: z.object({
        body: z.object({}),
        query: pageQuery,
        params: z.object({})
    }),
    allQuestions: z.object({
        body: z.object({}),
        query: chapterPageQuery,
        params: z.object({})
    }),
    wrong: z.object({
        body: z.object({}),
        query: pageQuery,
        params: z.object({})
    }),
    right: z.object({
        body: z.object({}),
        query: pageQuery,
        params: z.object({})
    }),
    report: z.object({
        body: z.object({}),
        query: z.object({ subject_code: subjectCode }),
        params: z.object({})
    }),
    submit: z.object({
        body: z.object({
            subject_code: subjectCode,
            chapter,
            answers: z.array(z.object({
                question_id: questionId,
                answer: z.enum(ACADEMIC_ANSWER_KEYS)
            })).min(1).max(ACADEMIC_LIMITS.MAX_BATCH_SIZE)
                .refine((answers) => uniqueQuestionIds(answers.map(({ question_id }) => question_id)), {
                    message: "A question can appear only once in an answer batch."
                })
        }),
        query: z.object({}),
        params: z.object({})
    }),
    markDone: z.object({
        body: z.object({
            subject_code: subjectCode,
            chapter,
            question_ids: z.array(questionId).min(1).max(ACADEMIC_LIMITS.MAX_BATCH_SIZE)
                .refine(uniqueQuestionIds, { message: "Question IDs must be unique." })
        }),
        query: z.object({}),
        params: z.object({})
    }),
    restart: z.object({
        body: z.object({
            subject_code: subjectCode,
            chapters: z.array(chapter).min(1).max(ACADEMIC_LIMITS.MAX_BATCH_SIZE)
                .refine(uniqueQuestionIds, { message: "Chapter numbers must be unique." })
        }),
        query: z.object({}),
        params: z.object({})
    }),
    // ==========================================
    //           CQ VALIDATORS
    // ==========================================
    cqChapterSummary: z.object({
        body: z.object({}),
        query: cqChapterSummaryQuery,
        params: z.object({})
    }),
    cqQuestions: z.object({
        body: z.object({}),
        query: cqQuestionsQuery,
        params: z.object({})
    }),
    cqMarkDone: z.object({
        body: cqMarkDoneBody,
        query: z.object({}),
        params: z.object({})
    }),
    cqResetProgress: z.object({
        body: cqChapterBody,
        query: z.object({}),
        params: z.object({})
    })
};
```

## File: src/modules/admin/admin.battle.service.js
```javascript
import { redis } from "../../config/redis.js";
import { BATTLE_KEYS } from "../battle/battle.redis.js";
import { AppLogger } from "../../utils/logger.js";
export const AdminBattleService = {
    async getActiveBattles() {
        // 🚀 OPTIMIZATION: Replaced O(N) keyspace SCAN with O(1) SET lookup.
        // We now maintain a dedicated Redis SET of active battle IDs.
        const battleIds = await redis.smembers("battle:active:ids");
        if (battleIds.length === 0) return [];
        // Fetch all payloads in a single MGET command (1 network trip)
        const payloadKeys = battleIds.map((id) => `battle:${id}:payload`);
        const rawBatch = await redis.mget(payloadKeys);
        const staleIds = [];
        const battles = [];
        for (let i = 0; i < battleIds.length; i++) {
            const raw = rawBatch[i];
            if (!raw) {
                staleIds.push(battleIds[i]);
                continue;
            }
            try {
                const state = JSON.parse(raw);
                // Safety check: If the battle is finalized but somehow still in the SET, clean it up
                if (state.phase === "finalized" || state.phase === "finalizing") {
                    staleIds.push(battleIds[i]);
                    continue;
                }
                battles.push({
                    battleId: state.battleId,
                    phase: state.phase,
                    players: state.players,
                    isBot: state.isBot,
                    isFriendBattle: state.isFriendBattle,
                    currentIndex: state.current_index,
                    totalQuestions: state.total_questions
                });
            } catch (e) {
                AppLogger.warn("Failed to parse active battle state in admin fetch", { battleId: battleIds[i] });
            }
        }
        // 🚀 OPTIMIZATION: Batch cleanup any stale IDs that expired or were missed
        if (staleIds.length > 0) {
            await redis.srem("battle:active:ids", ...staleIds);
        }
        return battles;
    },
    async forceCancelBattle(battleId) {
        const payloadKey = `battle:${battleId}:payload`;
        const raw = await redis.get(payloadKey);
        if (!raw) {
            await redis.srem("battle:active:ids", battleId);
            return { cancelled: false, reason: "Battle not found or already finished." };
        }
        let state;
        try {
            state = JSON.parse(raw);
        } catch {
            await redis.srem("battle:active:ids", battleId);
            return { cancelled: false, reason: "Corrupt state." };
        }
        // 1. Mark as cancelled so any pending worker jobs abort
        await redis.set(`battle:${battleId}:cancelled`, "admin_force_cancel", "EX", 60);
        // 2. Clear player locks so they can queue again
        for (const playerId of state.players) {
            await redis.del(BATTLE_KEYS.inBattle(playerId));
            await redis.del(BATTLE_KEYS.forfeitJob(playerId));
        }
        // 3. Wipe the battle state and remove from active index
        await redis.del(payloadKey);
        await redis.srem("battle:active:ids", battleId);
        return { cancelled: true, battleId };
    },
    // ... (keep clearUserBattleLock exactly as it is) ...
    async clearUserBattleLock(userId) {
        const keys = [
            BATTLE_KEYS.inBattle(userId),
            BATTLE_KEYS.waiting(userId),
            BATTLE_KEYS.searchRequest(userId),
            BATTLE_KEYS.socket(userId),
            BATTLE_KEYS.socketLock(userId),
            BATTLE_KEYS.profile(userId),
            BATTLE_KEYS.forfeitJob(userId),
            BATTLE_KEYS.matchupWithBotJob(userId),
            BATTLE_KEYS.noOpponentJob(userId)
        ];
        const deleted = await redis.del(...keys);
        return { userId, clearedKeys: deleted };
    }
};
```

## File: src/modules/admin/admin.controller.js
```javascript
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { AdminService } from "./admin.service.js";
import { AuditLog } from "../../models/auditLog.model.js";
import { setManualBadgeHolders } from "../profile/badges/badge.service.js";
import { runDailyBadgeEvaluation } from "../profile/badges/badge.cron.js";
import { AdminHealthService } from "./admin.health.service.js";
import { AdminBattleService } from "./admin.battle.service.js";
import { AdminContentService } from "./admin.content.service.js";
import { AdminSupportService } from "./admin.support.service.js";
import { broadcastAnnouncement } from "./admin.announcement.js";
export const AdminController = {
    listUsers: asyncHandler(async (req, res) => {
        const result = await AdminService.listUsers(req.query);
        return res.status(200).json(new ApiResponse(200, result, "Users fetched successfully."));
    }),
    updateUserStatus: asyncHandler(async (req, res) => {
        const result = await AdminService.updateUserStatus(req.user._id, req.params.userId, req.body.status, req);
        return res.status(200).json(new ApiResponse(200, result, `User status updated to ${req.body.status}.`));
    }),
    updateUserRole: asyncHandler(async (req, res) => {
        const result = await AdminService.updateUserRole(req.user._id, req.params.userId, req.body.role, req);
        return res.status(200).json(new ApiResponse(200, result, `User role updated to ${req.body.role}.`));
    }),
    setManualBadge: asyncHandler(async (req, res) => {
        const { badgeSlug } = req.params;
        const { userIds, maxHolders, metricValue } = req.body;
        const result = await setManualBadgeHolders({ badgeSlug, userIds, maxHolders, metricValue });
        await AuditLog.create({
            adminId: req.user._id,
            action: "BADGE_MANUAL_SET",
            metadata: { badgeSlug, userIds, maxHolders, metricValue },
            ipAddress: req.ip || req.socket?.remoteAddress,
            userAgent: req.headers["user-agent"]
        });
        return res.status(200).json(new ApiResponse(200, result, `Badge '${badgeSlug}' manually updated.`));
    }),
    triggerBadgeEvaluation: asyncHandler(async (req, res) => {
        const force = Boolean(req.body?.force);
        const result = await runDailyBadgeEvaluation({ force });
        await AuditLog.create({
            adminId: req.user._id,
            action: "BADGE_EVALUATION_TRIGGERED",
            metadata: { force },
            ipAddress: req.ip || req.socket?.remoteAddress,
            userAgent: req.headers["user-agent"]
        });
        return res.status(200).json(new ApiResponse(200, result, "Badge evaluation executed."));
    }),
    listAuditLogs: asyncHandler(async (req, res) => {
        const result = await AdminService.listAuditLogs(req.query);
        return res.status(200).json(new ApiResponse(200, result, "Audit logs fetched successfully."));
    }),
    getSystemHealth: asyncHandler(async (req, res) => {
        const health = await AdminHealthService.getSystemHealth();
        return res.status(200).json(new ApiResponse(200, health, "System health retrieved."));
    }),
    getDatabaseHealth: asyncHandler(async (req, res) => {
        const databases = await AdminHealthService.getDatabaseHealth();
        return res.status(200).json(new ApiResponse(200, { databases }, "Database health retrieved."));
    }),
    retryDatabaseConnection: asyncHandler(async (req, res) => {
        const { database } = req.params;
        const result = await AdminHealthService.retryDatabaseConnection(database);
        const statusCode = result.status === "connected"
            ? 200
            : result.status === "connecting"
                ? 202
                : 503;
        await AuditLog.create({
            adminId: req.user._id,
            action: "DATABASE_CONNECTION_RETRY",
            metadata: { database, status: result.status },
            ipAddress: req.ip || req.socket?.remoteAddress,
            userAgent: req.headers["user-agent"]
        });
        const message = result.status === "connected"
            ? `${database.toUpperCase()} database connection is healthy.`
            : result.status === "connecting"
                ? `${database.toUpperCase()} database retry started.`
                : `${database.toUpperCase()} database is still unavailable. Automatic retries will continue.`;
        return res.status(statusCode).json(new ApiResponse(statusCode, result, message));
    }),
    getActiveBattles: asyncHandler(async (req, res) => {
        const battles = await AdminBattleService.getActiveBattles();
        return res.status(200).json(new ApiResponse(200, battles, "Active battles retrieved."));
    }),
    forceCancelBattle: asyncHandler(async (req, res) => {
        const result = await AdminBattleService.forceCancelBattle(req.params.battleId);
        await AuditLog.create({ adminId: req.user._id, action: "BATTLE_FORCE_CANCELLED", metadata: req.params, ipAddress: req.ip, userAgent: req.headers["user-agent"] });
        return res.status(200).json(new ApiResponse(200, result, "Battle force cancel executed."));
    }),
    clearUserBattleLock: asyncHandler(async (req, res) => {
        const result = await AdminBattleService.clearUserBattleLock(req.params.userId);
        await AuditLog.create({ adminId: req.user._id, action: "USER_BATTLE_LOCK_CLEARED", targetUserId: req.params.userId, ipAddress: req.ip, userAgent: req.headers["user-agent"] });
        return res.status(200).json(new ApiResponse(200, result, "User battle lock cleared."));
    }),
    getUnverifiedQuestions: asyncHandler(async (req, res) => {
        const result = await AdminContentService.getUnverifiedQuestions(req.query);
        return res.status(200).json(new ApiResponse(200, result, "Unverified questions retrieved."));
    }),
    bulkUpdateVerification: asyncHandler(async (req, res) => {
        const { type, question_ids, status, note } = req.body;
        const result = await AdminContentService.bulkUpdateVerification({ type, questionIds: question_ids, status, note, adminId: req.user._id });
        await AuditLog.create({ adminId: req.user._id, action: "CONTENT_BULK_VERIFIED", metadata: { type, count: question_ids.length, status }, ipAddress: req.ip, userAgent: req.headers["user-agent"] });
        return res.status(200).json(new ApiResponse(200, result, "Questions verification updated."));
    }),
    getUserSupportData: asyncHandler(async (req, res) => {
        const data = await AdminSupportService.getUserSupportData(req.params.userId);
        return res.status(200).json(new ApiResponse(200, data, "User support data retrieved."));
    }),
    broadcastAnnouncement: asyncHandler(async (req, res) => {
        const { message } = req.body;
        const result = broadcastAnnouncement(message);
        await AuditLog.create({ adminId: req.user._id, action: "ANNOUNCEMENT_BROADCASTED", metadata: { message }, ipAddress: req.ip, userAgent: req.headers["user-agent"] });
        return res.status(200).json(new ApiResponse(200, result, "Announcement broadcasted."));
    })
};
```

## File: src/modules/admin/admin.health.service.js
```javascript
import mongoose from "mongoose";
import { redis } from "../../config/redis.js";
import { mainQueue } from "../../queues/main.queue.js";
import { getBattleSocketConnections } from "../../config/metrics.js";
import { getMongoConnectionHealth, retryMongoConnection } from "../../config/db.js";
export const AdminHealthService = {
  getDatabaseHealth() {
    return getMongoConnectionHealth();
  },
  async getSystemHealth() {
    // 1. Node.js & Socket Metrics
    const mem = process.memoryUsage();
    const nodeMetrics = {
      uptimeSeconds: Math.floor(process.uptime()),
      memory: {
        rss: `${Math.round(mem.rss / 1024 / 1024)} MB`,
        heapTotal: `${Math.round(mem.heapTotal / 1024 / 1024)} MB`,
        heapUsed: `${Math.round(mem.heapUsed / 1024 / 1024)} MB`,
        external: `${Math.round(mem.external / 1024 / 1024)} MB`
      },
      connectedBattleSockets: getBattleSocketConnections()
    };
    // 2. Redis Metrics
    let redisMetrics = { status: "error", memory: null, keys: null, connectedClients: null };
    try {
      const [info, dbsize, clients] = await Promise.all([
        redis.info("memory"),
        redis.dbsize(),
        redis.clientList()
      ]);
      const usedMemMatch = info.match(/used_memory_human:([^\r\n]+)/);
      redisMetrics = {
        status: "ok",
        memory: usedMemMatch ? usedMemMatch[1] : "unknown",
        keys: dbsize,
        connectedClients: clients ? clients.length : 0
      };
    } catch (e) { /* Redis might be temporarily unreachable */ }
    // 3. BullMQ Metrics
    let queueMetrics = { status: "error", counts: {} };
    try {
      const counts = await mainQueue.getJobCounts();
      queueMetrics = { status: "ok", counts };
    } catch (e) { /* ignore */ }
    // 4. MongoDB Metrics
    const databases = await getMongoConnectionHealth();
    const mainDatabase = databases.find((database) => database.name === "main");
    let mongoMetrics = {
      status: mainDatabase?.status === "connected" ? "ok" : "error",
      dataSize: null,
      collections: {},
      databases
    };
    try {
      if (mainDatabase?.status !== "connected") {
        throw new Error("Main database is not connected.");
      }
      const db = mongoose.connection.db;
      const stats = await db.stats();
      const collections = await db.listCollections().toArray();
      const collStatsArray = await Promise.all(
        collections.map(async (coll) => {
          const cStats = await db.collection(coll.name).stats();
          return [
            coll.name,
            {
              count: cStats.count,
              size: `${Math.round(cStats.size / 1024 / 1024)} MB`,
              avgObjSize: cStats.avgObjSize
            }
          ];
        })
      );
      const collStats = Object.fromEntries(collStatsArray);
      mongoMetrics = {
        status: "ok",
        dataSize: `${Math.round(stats.dataSize / 1024 / 1024)} MB`,
        storageSize: `${Math.round(stats.storageSize / 1024 / 1024)} MB`,
        collections: collStats,
        databases
      };
    } catch (error) {
      mongoMetrics.error = error?.name || "MongoDB health metrics unavailable";
    }
    return { node: nodeMetrics, redis: redisMetrics, queue: queueMetrics, mongo: mongoMetrics };
  },
  retryDatabaseConnection(name) {
    return retryMongoConnection(name);
  },
};
```

## File: src/modules/admin/admin.routes.js
```javascript
import { Router } from "express";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { verifyAdmin } from "../../middlewares/admin.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { AdminController } from "./admin.controller.js";
import { AdminValidator } from "./admin.validator.js";
const router = Router();
router.use(authenticateUser, verifyAdmin);
// --- Pillar A: User Management ---
router.get("/users", validate(AdminValidator.listUsers), AdminController.listUsers);
router.patch("/users/:userId/status", validate(AdminValidator.updateUserStatus), AdminController.updateUserStatus);
router.patch("/users/:userId/role", validate(AdminValidator.updateUserRole), AdminController.updateUserRole);
router.get("/users/:userId/support", validate(AdminValidator.getUserSupportData), AdminController.getUserSupportData); // TIER 2
// --- Pillar B: Badge & Economy Control ---
router.put("/badges/:badgeSlug", validate(AdminValidator.setManualBadge), AdminController.setManualBadge);
router.post("/badges/evaluate", AdminController.triggerBadgeEvaluation);
// --- Pillar C: Content Moderation (TIER 1) ---
router.get("/content/unverified", validate(AdminValidator.getUnverifiedQuestions), AdminController.getUnverifiedQuestions);
router.post("/content/verify", validate(AdminValidator.bulkUpdateVerification), AdminController.bulkUpdateVerification);
// --- Pillar D: System Health & Battle Oversight (TIER 1) ---
router.get("/system/health", AdminController.getSystemHealth);
router.get("/system/databases", AdminController.getDatabaseHealth);
router.post("/system/databases/:database/retry", validate(AdminValidator.retryDatabaseConnection), AdminController.retryDatabaseConnection);
router.get("/battles/active", AdminController.getActiveBattles);
router.post("/battles/:battleId/cancel", validate(AdminValidator.forceCancelBattle), AdminController.forceCancelBattle);
router.post("/battles/users/:userId/clear-lock", validate(AdminValidator.clearUserBattleLock), AdminController.clearUserBattleLock);
// --- Tier 2: System Announcements ---
router.post("/announcements/broadcast", validate(AdminValidator.broadcastAnnouncement), AdminController.broadcastAnnouncement);
// --- Audit Logs ---
router.get("/audit-logs", validate(AdminValidator.listAuditLogs), AdminController.listAuditLogs);
export default router;
```

## File: src/modules/admin/admin.validator.js
```javascript
import { z } from "zod";
import { VALID_USER_ROLES, VALID_USER_STATUSES } from "../../constants/user.constants.js";
import { BADGE_SLUGS } from "../profile/badges/badge.config.js";
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ObjectId");
const subjectCode = z.string().trim().min(1).max(32);
const chapter = z.coerce.number().int().positive();
export const AdminValidator = {
  listUsers: z.object({
    body: z.object({}),
    query: z.object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(20),
      search: z.string().trim().max(50).optional(),
      role: z.enum(VALID_USER_ROLES).optional(),
      status: z.enum(VALID_USER_STATUSES).optional()
    }),
    params: z.object({})
  }),
  updateUserStatus: z.object({
    body: z.object({ status: z.enum(VALID_USER_STATUSES) }),
    query: z.object({}),
    params: z.object({ userId: objectId })
  }),
  updateUserRole: z.object({
    body: z.object({ role: z.enum(VALID_USER_ROLES) }),
    query: z.object({}),
    params: z.object({ userId: objectId })
  }),
  setManualBadge: z.object({
    body: z.object({
      userIds: z.array(objectId).max(10),
      maxHolders: z.coerce.number().int().positive().optional(),
      metricValue: z.coerce.number().optional()
    }),
    query: z.object({}),
    params: z.object({ badgeSlug: z.literal(BADGE_SLUGS.ARCHITECT) })
  }),
  // UPDATED: Added advanced filters for audit logs
  listAuditLogs: z.object({
    body: z.object({}),
    query: z.object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(50),
      action: z.string().optional(),
      adminId: objectId.optional(),
      targetUserId: objectId.optional(),
      startDate: z.string().datetime().optional(),
      endDate: z.string().datetime().optional()
    }),
    params: z.object({})
  }),
  // NEW TIER 1 & 2 VALIDATORS
  forceCancelBattle: z.object({ body: z.object({}), query: z.object({}), params: z.object({ battleId: z.string().min(1) }) }),
  clearUserBattleLock: z.object({ body: z.object({}), query: z.object({}), params: z.object({ userId: objectId }) }),
  getUnverifiedQuestions: z.object({
    body: z.object({}),
    query: z.object({
      type: z.enum(["mcq", "cq"]).default("mcq"),
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(20),
      subject_code: subjectCode.optional(),
      chapter: chapter.optional()
    }),
    params: z.object({})
  }),
  bulkUpdateVerification: z.object({
    body: z.object({
      type: z.enum(["mcq", "cq"]).default("mcq"),
      question_ids: z.array(objectId).min(1).max(100),
      status: z.enum(["verified", "rejected", "flagged"]),
      note: z.string().trim().max(500).optional()
    }),
    query: z.object({}),
    params: z.object({})
  }),
  getUserSupportData: z.object({ body: z.object({}), query: z.object({}), params: z.object({ userId: objectId }) }),
  broadcastAnnouncement: z.object({ body: z.object({ message: z.string().trim().min(1).max(500) }), query: z.object({}), params: z.object({}) }),
  retryDatabaseConnection: z.object({
    body: z.object({}),
    query: z.object({}),
    params: z.object({ database: z.enum(["main", "mcq", "cq"]) })
  })
};
```

## File: src/modules/auth/authenticateAccessToken.js
```javascript
// src/modules/auth/authenticateAccessToken.js
import mongoose from "mongoose";
import { jwtDecrypt } from "jose";
import { ApiError } from "../../utils/ApiError.js";
import { CacheService } from "../../services/cache.service.js";
import { CACHE_KEYS, CACHE_TTL } from "../../constants/cache.constants.js";
import { securityConfig } from "../../config/env.js";
import { User } from "../../models/user.model.js";
import { Session } from "../../models/session.model.js";
export const authenticateAccessToken = async (accessToken) => {
    if (typeof accessToken !== "string" || accessToken.length === 0) {
        throw new ApiError(401, "Authentication token is missing.").asWarn();
    }
    if (await CacheService.get(CACHE_KEYS.BLACKLIST_TOKEN(accessToken))) {
        throw new ApiError(401, "Session expired. Please log in again.").asWarn();
    }
    let payload;
    try {
        ({ payload } = await jwtDecrypt(accessToken, securityConfig.tokens.accessTokenSecret));
    } catch (error) {
        const message = error.code === "ERR_JWT_EXPIRED" || error.message?.includes("expired")
            ? "Access token has expired."
            : "Access token is invalid.";
        throw new ApiError(401, message).asWarn();
    }
    const { userId, sessionId, tokenVersion } = payload;
    if (
        typeof userId !== "string" ||
        !mongoose.isValidObjectId(userId) ||
        typeof sessionId !== "string" ||
        !mongoose.isValidObjectId(sessionId) ||
        !Number.isSafeInteger(tokenVersion)
    ) {
        throw new ApiError(401, "Access token is invalid.").asWarn();
    }
    // 🚀 OPTIMIZATION: Check Redis cache first to avoid DB IOPS on every request
    let user = null;
    const cacheKey = CACHE_KEYS.AUTH_USER(userId);
    try {
        const cachedRaw = await CacheService.get(cacheKey);
        if (cachedRaw) {
            const cached = JSON.parse(cachedRaw);
            // Validate cache against JWT claims to ensure it hasn't been revoked
            if (cached.status === "ACTIVE" && cached.tokenVersion === tokenVersion) {
                user = cached;
            } else {
                await CacheService.del(cacheKey);
            }
        }
    } catch (error) {
        // Redis failure shouldn't break auth, fall through to DB
    }
    if (!user) {
        const [dbUser, session] = await Promise.all([
            User.findById(userId).select("_id username avatar role tier tokenVersion status profile.education_level profile.education_year profile.education_stream"),
            Session.findOne({
                _id: sessionId,
                user: userId,
                isValid: true,
                expiresAt: { $gt: new Date() }
            }).select("_id")
        ]);
        if (!dbUser || dbUser.status !== "ACTIVE" || dbUser.tokenVersion !== tokenVersion || !session) {
            throw new ApiError(401, "Session has expired or been revoked.").asWarn();
        }
        user = dbUser;
        // 🚀 OPTIMIZATION: Store in Redis for 60 seconds
        try {
            const cachePayload = {
                _id: user._id.toString(),
                username: user.username,
                avatar: user.avatar,
                role: user.role,
                tier: user.tier,
                tokenVersion: user.tokenVersion,
                status: user.status,
                profile: user.profile
            };
            await CacheService.set(cacheKey, JSON.stringify(cachePayload), CACHE_TTL.AUTH_USER);
        } catch (error) {
            // Ignore cache write failures
        }
    }
    return {
        token: accessToken,
        user: {
            _id: user._id.toString(),
            username: user.username,
            avatar_url: user.avatar?.url || null,
            role: user.role,
            tier: user.tier,
            tokenVersion: user.tokenVersion,
            profile: {
                education_level: user.profile?.education_level || "HSC",
                education_year: user.profile?.education_year || 1,
                education_stream: user.profile?.education_stream || "SCIENCE"
            }
        }
    };
};
```

## File: src/modules/battle/battle.bot.js
```javascript
import { randomInt } from "node:crypto";
export const createBotAnswerPlan = (questionCount, getRandomInt = randomInt) => {
    if (!Number.isSafeInteger(questionCount) || questionCount < 1) {
        throw new TypeError("Bot answer plan requires a positive question count.");
    }
    const minCorrect = Math.ceil(questionCount * 0.50);
    const maxCorrect = questionCount;
    const correctCount = getRandomInt(minCorrect, maxCorrect + 1);
    const questionIndexes = Array.from({ length: questionCount }, (_, index) => index);
    for (let index = questionIndexes.length - 1; index > 0; index -= 1) {
        const swapIndex = getRandomInt(0, index + 1);
        [questionIndexes[index], questionIndexes[swapIndex]] =
            [questionIndexes[swapIndex], questionIndexes[index]];
    }
    return questionIndexes.slice(0, correctCount).sort((left, right) => left - right);
};
```

## File: src/modules/battle/battle.constants.js
```javascript
export const BATTLE_EVENTS = Object.freeze({
    SUBMIT_ANSWER: "SUBMIT_ANSWER",
    CANCEL_MATCHMAKING: "CANCEL_MATCHMAKING",
    MATCHMAKING_CANCELLED: "MATCHMAKING_CANCELLED",
    QUIT_BATTLE: "QUIT_BATTLE",
    STARTING_BATTLE: "STARTING_BATTLE",
    NO_OPPONENT_FOUND: "NO_OPPONENT_FOUND",
    NEXT_QUESTION: "NEXT_QUESTION",
    PLAYER_ANSWERED: "PLAYER_ANSWERED",
    SEND_CHAT_MESSAGE: "SEND_CHAT_MESSAGE",
    CHAT_MESSAGE: "CHAT_MESSAGE",
    DISPLAY_TYPING: "display_typing",
    CHAT_CONFIG: "CHAT_CONFIG",
    FINALIZE_BATTLE: "FINALIZE_BATTLE",
    FORFEITING_BATTLE: "FORFEITING_BATTLE",
    ROUND_TIMEOUT: "ROUND_TIMEOUT",
    USER_DISCONNECTED: "USER_DISCONNECTED",
    USER_RECONNECTED: "USER_RECONNECTED",
    BATTLE_STATE_SNAPSHOT: "BATTLE_STATE_SNAPSHOT",
    BATTLE_ERROR: "BATTLE_ERROR"
});
export const BATTLE_JOBS = Object.freeze({
    NO_OPPONENT_FOUND: "no_opp_found",
    MATCHUP_WITH_BOT: "matchup_with_bot",
    NEXT_QUESTION: "next_question",
    ROUND_TIMEOUT: "round_timeout",
    BOT_SUBMIT_ANSWER: "bot_submit_answer",
    BOT_CHAT: "bot_chat",
    BOT_CHAT_SEND: "bot_chat_send",
    FORFEIT_BATTLE: "forfeit_battle",
    FINALIZE_BATTLE: "finalize_battle"
});
export const BATTLE_TTL_SECONDS = Object.freeze({
    BOT_MATCH_MIN_DELAY: 5,
    BOT_MATCH_MAX_DELAY: 20,
    BATTLE_START_DELAY: 3,
    USER_BATTLE_LOCK: 15 * 60,
    USER_IN_BATTLE: 15 * 60,
    USER_SOCKET_ID: 15 * 60,
    MATCHMAKING_CANCEL: 5 * 60,
    JOB_ID: 60 * 60,
    BATTLE_OPPONENT: 65,
    BATTLE_STATE: 60 * 60,
    FORFEIT_DELAY: 15,
    ROUND_TURN_DELAY: 2,
    ROUND_TIMEOUT: 45,
    BOT_ANSWER_MIN_DELAY: 4,
    BOT_ANSWER_MAX_DELAY: 20
});
export const BATTLE_CHAT = Object.freeze({
    RATE_LIMIT: 40,
    RATE_WINDOW_SECONDS: 60,
    MAX_MESSAGE_LENGTH: 500,
    HISTORY_LIMIT: 100
});
export const BATTLE_BOT_CHAT = Object.freeze({
    // REDUCED: Only 10% of bots will even have the "talkative" personality trait
    TALKATIVE_CHANCE_PERCENT: 10, 
    MAX_REPLY_LENGTH: 80,
    MIN_REPLY_WORDS: 1,
    MAX_REPLY_WORDS: 4,
    // SLASHED: If user spams, bot shuts up completely.
    // Turn 1: 40%, Turn 2: 20%, Turn 3: 10%, Turn 4+: 0%
    REACTIVE_REPLY_CHANCES_PERCENT: Object.freeze([30, 20, 10, 5, 1, 1, 1, 1, 0, 0, 0, 0]),
    // REDUCED: Absolute floor is 0. If they message 12+ times, bot will NEVER reply.
    REACTIVE_REPLY_FLOOR_PERCENT: 0, 
    REACTIVE_DELAY_MIN_INCREASE_PER_TURN_MS: 250,
    REACTIVE_DELAY_MAX_INCREASE_PER_TURN_MS: 700,
    REACTIVE_DELAY_MAX_ADDITIONAL_MS: 7000,
    // SLASHED: Reduced proactive chat chances (bot talking on its own)
    PROACTIVE_CHANCES_PERCENT: Object.freeze({
        opening: 5,         // Was 8
        "mid-game": 2,      // Was 5
        "final-question": 5, // Was 8
        "round-result": 15  // Was 35 -> slashed to 15
    }),
    READ_DELAY_MIN_MS: 1500,
    READ_DELAY_MAX_MS: 3000,
    READ_DELAY_PER_CHARACTER_MS: 10,
    TYPING_MIN_MS: 800,
    TYPING_BASE_MS: 500,
    TYPING_PER_CHARACTER_MS: 45,
    TYPING_MAX_MS: 3000,
    CHAT_PENDING_TTL_SECONDS: 15,
    PROACTIVE_MIN_DELAY_MS: 2500,
    PROACTIVE_MAX_DELAY_MS: 7000
});
export const BATTLE_FORFEIT = Object.freeze({
    WINDOW_SECONDS: 60 * 60,
    LIMIT: 5,
    RESTRICTION_SECONDS: 30 * 60,
    POINT_PENALTY: 10
});
export const BATTLE_QUESTION_COUNT = 10;
export const BATTLE_ANSWER_KEYS = Object.freeze(["ক", "খ", "গ", "ঘ"]);
export const BATTLE_TIMEZONE = "Asia/Dhaka";
export const BATTLE_BOT_POOL_KEY = "battle:bots:available";
```

## File: src/modules/battle/battle.socket.js
```javascript
import { randomInt } from "node:crypto";
import { redis } from "../../config/redis.js";
import { mainQueue } from "../../queues/main.queue.js";
import { AppLogger } from "../../utils/logger.js";
import { ApiError } from "../../utils/ApiError.js";
import {
    BATTLE_CHAT,
    BATTLE_EVENTS,
    BATTLE_TTL_SECONDS
} from "./battle.constants.js";
import { BattleValidator, cancelSearchPayloadSchema } from "./battle.validator.js";
import { submitBattleAnswer } from "./battle.rounds.js";
import { scheduleBattleForfeit } from "./battle.jobs.js";
import {
    BATTLE_KEYS,
    BATTLE_META_SCRIPT,
    CLAIM_SOCKET_SCRIPT,
    CLEAN_WAITING_SCRIPT,
    REFRESH_SOCKET_SCRIPT,
    RELEASE_SOCKET_SCRIPT,
    BATTLE_CHAT_SCRIPT,
    COUNT_BOT_CHAT_TURN_SCRIPT,
    redisCall
} from "./battle.redis.js";
import { cancelMatchmaking } from "./battle.matchmaking-cancel.js";
import { sanitizeQuestion } from "./battle.questions.js";
import { setBattleSocketConnections } from "../../config/metrics.js";
import {
    getBotChatReplyDelay,
    getBotReplyChancePercent
} from "./battle.bot-chat.dialogues.js";
import { scheduleBotChatReply } from "./battle.jobs.js";
import { getUserBadges } from "../../modules/profile/badges/badge.redis.js";
const RELEASE_GUARD_SCRIPT = `
if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end
return 0
`;
const connectedBattleSocketIds = new Set();
const DELETE_JOB_REFERENCE_SCRIPT = `
if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end
return 0
`;
const throwSocketInUse = () => {
    const error = new Error("A battle socket is already connected for this account.");
    error.code = "BATTLE_SOCKET_IN_USE";
    error.data = { code: error.code, retryable: true };
    return error;
};
const removeDelayedJob = async (jobId) => {
    if (!jobId) return;
    const job = await mainQueue.getJob(jobId);
    if (!job) return;
    const state = await job.getState();
    if (state === "delayed" || state === "waiting" || state === "waiting-children") {
        await job.remove();
    }
};
// 🚀 OPTIMIZATION: Reads only the routing metadata (~200 bytes) instead of the
// full battle payload when we just need the player list / bot flags.
const readBattleMeta = async (battleId) => {
    const result = await redisCall(
        BATTLE_META_SCRIPT,
        [BATTLE_KEYS.payload(battleId)],
        [""]
    );
    if (result[0] !== "OK") return null;
    try {
        return JSON.parse(result[1]);
    } catch (error) {
        AppLogger.error("Corrupt battle metadata returned from Redis", error, {
            component: "battle-socket",
            battleId
        });
        return null;
    }
};
export const claimBattleSocket = async (socket, namespace) => {
    const userId = socket.data.user._id;
    const guardKey = BATTLE_KEYS.socketGuard(userId);
    const acquiredGuard = await redis.set(
        guardKey,
        socket.id,
        "EX",
        10,
        "NX"
    );
    if (!acquiredGuard) throw throwSocketInUse();
    try {
        const lockKey = BATTLE_KEYS.socketLock(userId);
        const currentOwner = await redis.get(lockKey);
        if (currentOwner && currentOwner !== socket.id) {
            if (socket.handshake.auth?.reconnect !== true) {
                throw throwSocketInUse();
            }
            const existingSockets = await namespace.in(currentOwner).fetchSockets();
            if (existingSockets.length) throw throwSocketInUse();
        }
        const userBadges = await getUserBadges(userId);
        const profile = JSON.stringify({
            _id: userId,
            username: socket.data.user.username,
            tier: socket.data.user.tier,
            avatar_url: socket.data.user.avatar_url,
            badge: userBadges
        });
        const claimed = await redisCall(
            CLAIM_SOCKET_SCRIPT,
            [lockKey, BATTLE_KEYS.socket(userId), BATTLE_KEYS.profile(userId)],
            [
                currentOwner || "",
                socket.id,
                profile,
                String(BATTLE_TTL_SECONDS.USER_BATTLE_LOCK),
                String(BATTLE_TTL_SECONDS.USER_SOCKET_ID)
            ]
        );
        if (!claimed) throw throwSocketInUse();
        socket.data.battleOwnershipClaimed = true;
        return currentOwner;
    } finally {
        await redis.eval(RELEASE_GUARD_SCRIPT, 1, guardKey, socket.id);
    }
};
const emitResumeSnapshot = async (socket, battleId) => {
    // NOTE: This intentionally keeps the full payload read. A resume needs
    // questions, scores, answer maps and profiles. It happens once per reconnect.
    const rawState = await redis.get(BATTLE_KEYS.payload(battleId));
    if (!rawState) {
        socket.emit("BATTLE_ERROR", { message: "Battle state is no longer available." });
        return false;
    }
    let state;
    try {
        state = JSON.parse(rawState);
    } catch (error) {
        AppLogger.error("Corrupt battle state in Redis", error, {
            component: "battle-socket",
            battleId
        });
        socket.emit("BATTLE_ERROR", { message: "Battle state could not be restored." });
        return false;
    }
    if (!Array.isArray(state.players) || !state.players.includes(socket.data.user._id)) {
        socket.emit("BATTLE_ERROR", { message: "This account is not part of the battle." });
        return false;
    }
    const chat = (await redis.lrange(BATTLE_KEYS.chat(battleId), -20, -1)).map((message) => {
        try {
            return JSON.parse(message);
        } catch (error) {
            AppLogger.error("Corrupt battle chat entry in Redis", error, {
                component: "battle-chat",
                battleId
            });
            throw error;
        }
    });
    const question = state.questions?.[state.current_index];
    socket.emit(BATTLE_EVENTS.BATTLE_STATE_SNAPSHOT, {
        battleId,
        yourUserId: socket.data.user._id,
        players: state.players.map((userId) => ({
            userId,
            isBot: userId === state.botuserid,
            ...state.player_profiles?.[userId]
        })),
        scores: state.scores,
        total_questions: state.total_questions,
        current_index: state.current_index,
        phase: state.phase,
        timeout_seconds: state.phase === "active" && Number.isFinite(Number(state.round_started_at))
            ? Math.max(0, BATTLE_TTL_SECONDS.ROUND_TIMEOUT - (Date.now() - Number(state.round_started_at)) / 1000)
            : BATTLE_TTL_SECONDS.ROUND_TIMEOUT,
        answered_count: state.answered_count,
        chat,
        hasAnswered: state.players_answers?.[socket.data.user._id]?.[state.current_index] !== undefined,
        question: question ? sanitizeQuestion(question) : null
    });
    return { players: state.players, botUserId: state.botuserid };
};
export const registerBattleSocketHandlers = (battleNamespace) => {
    battleNamespace.on("connection", (socket) => {
        socket.emit(BATTLE_EVENTS.CHAT_CONFIG, {
            maxMessageLength: BATTLE_CHAT.MAX_MESSAGE_LENGTH,
            messagesPerMinute: BATTLE_CHAT.RATE_LIMIT,
            historyLimit: BATTLE_CHAT.HISTORY_LIMIT,
            matchmakingWaitSeconds: BATTLE_TTL_SECONDS.BOT_MATCH_MAX_DELAY
        });
        if (!connectedBattleSocketIds.has(socket.id)) {
            connectedBattleSocketIds.add(socket.id);
            setBattleSocketConnections(connectedBattleSocketIds.size);
        }
        const userId = socket.data.user._id;
        let heartbeat;
        const initialize = async () => {
            heartbeat = setInterval(() => {
                redisCall(
                    REFRESH_SOCKET_SCRIPT,
                    [
                        BATTLE_KEYS.socketLock(userId),
                        BATTLE_KEYS.socket(userId),
                        BATTLE_KEYS.profile(userId)
                    ],
                    [
                        socket.id,
                        String(BATTLE_TTL_SECONDS.USER_BATTLE_LOCK),
                        String(BATTLE_TTL_SECONDS.USER_SOCKET_ID)
                    ]
                ).catch((error) => {
                    AppLogger.error("Failed to refresh battle socket ownership", error, {
                        component: "battle-socket",
                        userId
                    });
                });
            }, 5 * 60 * 1000);
            heartbeat.unref();
            const battleId = await redis.get(BATTLE_KEYS.inBattle(userId));
            if (!battleId) return;
            const snapshot = await emitResumeSnapshot(socket, battleId);
            if (snapshot) {
                const forfeitJobId = await redis.get(BATTLE_KEYS.forfeitJob(userId));
                await removeDelayedJob(forfeitJobId);
                if (forfeitJobId) {
                    await redisCall(
                        DELETE_JOB_REFERENCE_SCRIPT,
                        [BATTLE_KEYS.forfeitJob(userId)],
                        [forfeitJobId]
                    );
                }
                for (const playerId of snapshot.players) {
                    if (playerId !== userId && playerId !== snapshot.botUserId) {
                        battleNamespace.to(playerId).emit(BATTLE_EVENTS.USER_RECONNECTED, { userId });
                    }
                }
            }
        };
        socket.on(BATTLE_EVENTS.CANCEL_MATCHMAKING, async (payload, acknowledge) => {
            const parsed = cancelSearchPayloadSchema.safeParse(payload);
            if (!parsed.success) {
                if (typeof acknowledge === "function") {
                    acknowledge({ success: false, message: "Matchmaking request ID is invalid." });
                }
                return;
            }
            try {
                const requestId = parsed.data.request_id;
                const result = await cancelMatchmaking(String(userId), requestId);
                if (result.status === "MATCHED") {
                    if (typeof acknowledge === "function") {
                        acknowledge({ success: true, status: "matched", battleId: result.battleId });
                    }
                    return;
                }
                if (result.status === "MATCH_CANCELLED" && !result.isBot && result.opponentId) {
                    socket.nsp.to(result.opponentId).emit(BATTLE_EVENTS.MATCHMAKING_CANCELLED, {
                        battleId: result.battleId,
                        requestId: result.opponentRequestId
                    });
                }
                if (["STALE", "CANCELLED", "IDLE", "MATCH_CANCELLED"].includes(result.status)) {
                    if (typeof acknowledge === "function") {
                        acknowledge({
                            success: true,
                            status: result.status === "STALE" ? "stale" : "cancelled",
                            battleId: result.battleId
                        });
                    }
                    return;
                }
                throw new Error(`Unexpected matchmaking cancellation result: ${result.status}`);
            } catch (error) {
                AppLogger.error("Battle matchmaking cancellation failed", error, {
                    component: "battle-matchmaking",
                    userId,
                    socketId: socket.id
                });
                if (typeof acknowledge === "function") {
                    acknowledge({ success: false, message: "Matchmaking cancellation failed." });
                }
            }
        });
        socket.on(BATTLE_EVENTS.SUBMIT_ANSWER, async (payload, acknowledge) => {
            const parsed = BattleValidator.submitAnswerSchema.safeParse(payload);
            if (!parsed.success) {
                const error = { success: false, message: "Answer payload is invalid." };
                if (typeof acknowledge === "function") acknowledge(error);
                else socket.emit("BATTLE_ERROR", error);
                return;
            }
            try {
                const battleId = await redis.get(BATTLE_KEYS.inBattle(userId));
                if (!battleId) throw new ApiError(409, "You are not currently in a battle.");
                const result = await submitBattleAnswer({
                    battleId,
                    userId,
                    questionIndex: parsed.data.question_index,
                    answer: parsed.data.answer
                });
                if (typeof acknowledge === "function") acknowledge({
                    success: true,
                    correct: result.correct,
                    correct_answer: result.correctAnswer,
                    duplicate: result.duplicate === true
                });
            } catch (error) {
                if (error.statusCode && error.statusCode < 500) {
                    AppLogger.warn("Battle answer submission rejected", {
                        component: "battle-rounds",
                        userId,
                        socketId: socket.id,
                        error: error.message
                    });
                } else {
                    AppLogger.error("Battle answer submission failed", error, {
                        component: "battle-rounds",
                        userId,
                        socketId: socket.id
                    });
                }
                const response = {
                    success: false,
                    message: error.statusCode && error.statusCode < 500
                        ? error.message
                        : "Answer submission failed. Please retry."
                };
                if (typeof acknowledge === "function") acknowledge(response);
                else socket.emit("BATTLE_ERROR", response);
            }
        });
        socket.on(BATTLE_EVENTS.SEND_CHAT_MESSAGE, async (payload, acknowledge) => {
            const parsed = BattleValidator.chatMessageSchema.safeParse(payload);
            if (!parsed.success) {
                if (typeof acknowledge === "function") acknowledge({
                    success: false,
                    message: `Chat message must contain 1 to ${BATTLE_CHAT.MAX_MESSAGE_LENGTH} characters.`
                });
                return;
            }
            try {
                const battleId = await redis.get(BATTLE_KEYS.inBattle(userId));
                if (!battleId) throw new ApiError(409, "You are not currently in a battle.");
                const result = await redisCall(
                    BATTLE_CHAT_SCRIPT,
                    [
                        BATTLE_KEYS.payload(battleId),
                        BATTLE_KEYS.chat(battleId),
                        BATTLE_KEYS.chatRate(battleId, userId),
                        BATTLE_KEYS.inBattle(userId),
                        BATTLE_KEYS.chatMessage(
                            battleId,
                            userId,
                            parsed.data.client_message_id || "legacy"
                        )
                    ],
                    [
                        userId,
                        battleId,
                        String(BATTLE_CHAT.RATE_WINDOW_SECONDS),
                        String(BATTLE_CHAT.RATE_LIMIT),
                        socket.data.user.username || "",
                        socket.data.user.avatar_url || "",
                        parsed.data.message,
                        String(BATTLE_CHAT.HISTORY_LIMIT),
                        String(BATTLE_TTL_SECONDS.BATTLE_STATE),
                        parsed.data.client_message_id || ""
                    ]
                );
                if (result[0] !== "OK" && result[0] !== "DUPLICATE") {
                    const statusCode = result[0] === "RATE_LIMIT" ? 429
                        : result[0] === "NOT_PLAYER" ? 403
                            : result[0] === "NOT_ACTIVE" ? 409 : 404;
                    throw new ApiError(statusCode, result[0] === "RATE_LIMIT"
                        ? "Chat rate limit reached. Try again shortly."
                        : "Chat is not available for this battle.");
                }
                const message = JSON.parse(result[1]);
                if (result[0] === "DUPLICATE") {
                    if (typeof acknowledge === "function") acknowledge({ success: true, message });
                    return;
                }
                // 🚀 OPTIMIZATION: Removed the redundant redis.get(payload) + JSON.parse.
                // The chat script already had the state decoded and returned the
                // player list + bot routing flags atomically with the append.
                const state = typeof result[2] === "string" ? JSON.parse(result[2]) : null;
                if (!state || !Array.isArray(state.players)) {
                    throw new ApiError(409, "Battle is no longer active.");
                }
                for (const playerId of state.players) {
                    battleNamespace.to(playerId).emit(BATTLE_EVENTS.CHAT_MESSAGE, message);
                }
                if (state.isBot && state.botuserid && state.botuserid !== userId) {
                    const turnResult = await redisCall(
                        COUNT_BOT_CHAT_TURN_SCRIPT,
                        [BATTLE_KEYS.payload(battleId), BATTLE_KEYS.botChatTurns(battleId)],
                        [
                            state.botuserid,
                            userId,
                            String(BATTLE_TTL_SECONDS.BATTLE_STATE)
                        ]
                    );
                    if (turnResult[0] === "CORRUPT") {
                        throw new Error(`Battle ${battleId} state is corrupted.`);
                    }
                    if (turnResult[0] === "OK") {
                        const userTurn = Number(turnResult[1]);
                        const replyChance = getBotReplyChancePercent(userTurn);
                        if (Number.isSafeInteger(userTurn) && randomInt(0, 100) < replyChance) {
                            scheduleBotChatReply(
                                battleId,
                                state.botuserid,
                                userId,
                                parsed.data.message,
                                getBotChatReplyDelay(parsed.data.message.length, userTurn)
                            ).catch((error) => {
                                AppLogger.error("Could not schedule bot chat reply", error, {
                                    component: "battle-bot-chat",
                                    battleId,
                                    userId
                                });
                            });
                        }
                    }
                }
                if (typeof acknowledge === "function") acknowledge({ success: true, message });
            } catch (error) {
                if (!(error instanceof ApiError) || error.statusCode >= 500) {
                    AppLogger.error("Battle chat message could not be processed", error, {
                        component: "battle-chat",
                        userId
                    });
                }
                if (typeof acknowledge === "function") acknowledge({
                    success: false,
                    statusCode: error.statusCode || 500,
                    message: error.statusCode && error.statusCode < 500
                        ? error.message
                        : "Chat message could not be sent."
                });
            }
        });
        socket.on(BATTLE_EVENTS.QUIT_BATTLE, async (_payload, acknowledge) => {
            const ack = typeof _payload === "function" ? _payload : acknowledge;
            try {
                const battleId = await redis.get(BATTLE_KEYS.inBattle(userId));
                if (!battleId) throw new ApiError(409, "You are not currently in a battle.");
                const job = await scheduleBattleForfeit(battleId, userId, socket.id, 0);
                await redis.set(
                    BATTLE_KEYS.forfeitJob(userId),
                    job.id,
                    "EX",
                    BATTLE_TTL_SECONDS.JOB_ID
                );
                if (typeof ack === "function") ack({ success: true });
            } catch (error) {
                AppLogger.error("Could not schedule battle quit", error, {
                    component: "battle-forfeit",
                    userId
                });
                const response = { success: false, message: "Battle quit could not be processed." };
                if (typeof ack === "function") ack(response);
                else socket.emit("BATTLE_ERROR", response);
            }
        });
        socket.on("disconnect", () => {
            if (connectedBattleSocketIds.delete(socket.id)) {
                setBattleSocketConnections(connectedBattleSocketIds.size);
            }
            if (heartbeat) clearInterval(heartbeat);
            if (!socket.data.battleOwnershipClaimed) return;
            (async () => {
                let battleId = await redis.get(BATTLE_KEYS.inBattle(userId));
                const released = await redisCall(
                    RELEASE_SOCKET_SCRIPT,
                    [
                        BATTLE_KEYS.socketLock(userId),
                        BATTLE_KEYS.socket(userId),
                        BATTLE_KEYS.inBattle(userId),
                        BATTLE_KEYS.profile(userId)
                    ],
                    [socket.id]
                );
                if (!released) return;
                if (!battleId) battleId = await redis.get(BATTLE_KEYS.inBattle(userId));
                if (battleId) {
                    const forfeitJob = await scheduleBattleForfeit(
                        battleId,
                        userId,
                        socket.id,
                        BATTLE_TTL_SECONDS.FORFEIT_DELAY * 1000
                    );
                    await redis.set(
                        BATTLE_KEYS.forfeitJob(userId),
                        forfeitJob.id,
                        "EX",
                        BATTLE_TTL_SECONDS.JOB_ID
                    );
                    if (await redis.get(BATTLE_KEYS.socket(userId))) {
                        await removeDelayedJob(forfeitJob.id);
                        await redisCall(
                            DELETE_JOB_REFERENCE_SCRIPT,
                            [BATTLE_KEYS.forfeitJob(userId)],
                            [forfeitJob.id]
                        );
                        return;
                    }
                    // 🚀 OPTIMIZATION: Metadata-only read instead of full payload parse.
                    const state = await readBattleMeta(battleId);
                    if (state && Array.isArray(state.players)) {
                        for (const playerId of state.players) {
                            if (playerId !== userId && (!state.isBot || playerId !== state.botuserid)) {
                                battleNamespace.to(playerId).emit(BATTLE_EVENTS.USER_DISCONNECTED, { userId });
                            }
                        }
                    }
                    return;
                }
                try {
                    const { FriendBattleService } = await import("../battle-friend/battle-friend.service.js");
                    await FriendBattleService.cancelPendingForUser(userId);
                } catch (error) {
                    AppLogger.error("Could not cancel pending friend battles after disconnect", error, {
                        component: "friend-battle-disconnect",
                        userId,
                        socketId: socket.id
                    });
                }
                const [marker, jobId] = await Promise.all([
                    redis.get(BATTLE_KEYS.waiting(userId)),
                    redis.get(BATTLE_KEYS.matchupWithBotJob(userId))
                ]);
                const cleanedWaiting = await redisCall(
                    CLEAN_WAITING_SCRIPT,
                    [BATTLE_KEYS.waiting(userId), BATTLE_KEYS.matchupWithBotJob(userId)],
                    [userId, marker || "", jobId || ""]
                );
                if (cleanedWaiting) await removeDelayedJob(jobId);
            })().catch((error) => {
                AppLogger.error("Battle socket disconnect cleanup failed", error, {
                    component: "battle-socket",
                    userId,
                    socketId: socket.id
                });
            });
        });
        initialize().catch((error) => {
            AppLogger.error("Failed to initialize battle socket", error, {
                component: "battle-socket",
                userId,
                socketId: socket.id
            });
            socket.emit("BATTLE_ERROR", { message: "Battle connection could not be initialized." });
            socket.disconnect(true);
        });
    });
};
```

## File: src/modules/battle/battle.state.js
```javascript
export const createBattleState = ({
    battleId,
    subjectCode,
    chapter,
    questions,
    players,
    botUserId = null,
    botCorrectQuestionIndexes = [],
    botChatProfile = null,
    isFriendBattle = false
}) => {
    const ids = players.map(({ _id }) => _id);
    return {
        battleId,
        subject_code: subjectCode,
        chapter,
        questions,
        total_questions: questions.length,
        current_index: -1,
        phase: "starting",
        players: ids,
        // UPDATED: Map the badge into the player profiles
        player_profiles: Object.fromEntries(
            players.map((player) => [player._id, {
                username: player.username,
                tier: player.tier,
                avatar_url: player.avatar_url || null,
                badge: player.badge || { hasBadge: false, code: null }
            }])
        ),
        scores: Object.fromEntries(ids.map((userId) => [userId, 0])),
        players_answers: Object.fromEntries(ids.map((userId) => [userId, {}])),
        answered_count: 0,
        round_started_at: null,
        round_timed_out: false,
        players_last_answered_at: Object.fromEntries(ids.map((userId) => [userId, null])),
        players_answered_durations: Object.fromEntries(ids.map((userId) => [userId, {}])),
        isBot: Boolean(botUserId),
        botuserid: botUserId,
        bot_correct_question_indexes: botUserId ? botCorrectQuestionIndexes : [],
        bot_chat_personality: botUserId ? botChatProfile?.personality || null : null,
        bot_can_proactively_chat: botUserId ? Boolean(botChatProfile?.canProactivelyChat) : false,
        isFriendBattle,
        isForfeit: false,
        forfeitedUserId: null
    };
};
```

## File: src/modules/profile/badges/badge.evaluator.js
```javascript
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
      DEFAULT_BADGE_DEFINITIONS.map((definition) => ({
        updateOne: {
          filter: { badgeSlug: definition.badgeSlug },
          update: {
            $setOnInsert: {
              badgeSlug: definition.badgeSlug,
              maxHolders: definition.maxHolders,
              evaluationMetric: definition.evaluationMetric,
              evaluationProcess: definition.evaluationProcess,
              holders: [],
              previousHolders: [],
              lastEvaluatedDateKey: null,
            },
          },
          upsert: true,
        },
      })),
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
 * rolling period. Draws, forfeits, bots, malformed matches and self-matches
 * do not contribute.
 */
export async function evaluateButcherBadge(maxHolders, dateKey, now = new Date()) {
  const windowStartUtc = getDhakaDayStartUtc(BUTCHER_WINDOW_DAYS - 1, now);
  const results = await BattleHistory.aggregate([
    {
      $match: {
        createdAt: { $gte: windowStartUtc, $lte: now },
        winner: { $nin: [null, "DRAW"] },
        isForfeit: { $ne: true },
        isBot: { $ne: true },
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
```

## File: src/modules/profile/badges/badge.redis.js
```javascript
import mongoose from "mongoose";
import { redis } from "../../../config/redis.js";
import { AppLogger } from "../../../utils/logger.js";
import { User } from "../../../models/user.model.js";
import { BadgeState } from "./badgeState.model.js";
import {
  BADGE_CODE_BY_SLUG,
  BADGE_PRIORITY_ORDER,
  DEFAULT_BADGE_DEFINITIONS,
} from "./badge.config.js";
import { withBadgeAllocationLock } from "./badge.lock.js";
const REDIS_KEYS = Object.freeze({
  ACTIVE_BY_USER: "badges:active_by_user",
  CACHE_READY: "badges:active_by_user:ready",
  CHAMPIONS_LIST: "badges:champions_list",
});
const BADGE_CODES = new Set(Object.values(BADGE_CODE_BY_SLUG));
const PRIORITY = new Map(BADGE_PRIORITY_ORDER.map((slug, index) => [slug, index]));
const SLUG_BY_CODE = new Map(
  Object.entries(BADGE_CODE_BY_SLUG).map(([slug, code]) => [code, slug])
);
const PUBLISH_CACHE_SCRIPT = `
if redis.call("EXISTS", KEYS[1]) == 1 then
  redis.call("RENAME", KEYS[1], KEYS[2])
  redis.call("PERSIST", KEYS[2])
else
  redis.call("DEL", KEYS[2])
end
redis.call("SET", KEYS[3], "1")
redis.call("DEL", KEYS[4])
return 1
`;
let lastFallbackLogAt = 0;
const emptyBadge = () => ({ hasBadge: false, code: null });
const getPriority = (slug) => PRIORITY.get(slug) ?? Number.MAX_SAFE_INTEGER;
function logCacheFallback(error) {
  if (Date.now() - lastFallbackLogAt < 60_000) return;
  lastFallbackLogAt = Date.now();
  AppLogger.warn("[Badges] Redis cache unavailable; using MongoDB assignments.", {
    component: "badge-cache",
    errorName: error?.name || "RedisError",
  });
}
async function publishBadgeCache() {
  const states = await BadgeState.find({})
    .select("badgeSlug holders.userId")
    .lean();
  const holderIds = Array.from(
    new Set(states.flatMap((state) => (state.holders || []).map((holder) => String(holder.userId))))
  ).filter((userId) => mongoose.Types.ObjectId.isValid(userId));
  const activeUsers = holderIds.length
    ? await User.find({ _id: { $in: holderIds }, status: "ACTIVE" }).select("_id").lean()
    : [];
  const activeUserIds = new Set(activeUsers.map((user) => String(user._id)));
  const assignments = new Map();
  for (const state of states) {
    const code = BADGE_CODE_BY_SLUG[state.badgeSlug];
    if (!code) continue;
    for (const holder of state.holders || []) {
      const userId = String(holder.userId);
      if (!activeUserIds.has(userId)) continue;
      const previous = assignments.get(userId);
      if (!previous || getPriority(state.badgeSlug) < getPriority(previous.slug)) {
        assignments.set(userId, { slug: state.badgeSlug, code });
      }
    }
  }
  const entries = Object.fromEntries(
    Array.from(assignments, ([userId, assignment]) => [userId, assignment.code])
  );
  const tempKey = `${REDIS_KEYS.ACTIVE_BY_USER}:tmp:${process.pid}:${Date.now()}`;
  if (Object.keys(entries).length > 0) {
    await redis.hset(tempKey, entries);
    await redis.expire(tempKey, 60);
  }
  await redis.eval(
    PUBLISH_CACHE_SCRIPT,
    4,
    tempKey,
    REDIS_KEYS.ACTIVE_BY_USER,
    REDIS_KEYS.CACHE_READY,
    REDIS_KEYS.CHAMPIONS_LIST
  );
  return { synced: true, badgedUsersCount: Object.keys(entries).length };
}
export async function syncBadgesToRedis({ lockHeld = false } = {}) {
  if (lockHeld) return publishBadgeCache();
  const lock = await withBadgeAllocationLock(publishBadgeCache);
  return lock.acquired
    ? lock.result
    : { synced: false, skipped: true, reason: "allocation_in_progress" };
}
export async function invalidateBadgeCache() {
  try {
    await redis.del(REDIS_KEYS.CACHE_READY);
    return true;
  } catch (error) {
    logCacheFallback(error);
    return false;
  }
}
async function readBadgeMapFromRedis(userIds) {
  const response = await redis
    .multi()
    .get(REDIS_KEYS.CACHE_READY)
    .hmget(REDIS_KEYS.ACTIVE_BY_USER, ...userIds)
    .exec();
  for (const [error] of response || []) {
    if (error) throw error;
  }
  if (response?.[0]?.[1] !== "1") return null;
  const values = response?.[1]?.[1] || [];
  const badgeMap = {};
  for (const [index, userId] of userIds.entries()) {
    const code = values[index] || null;
    if (code && !BADGE_CODES.has(code)) return null;
    badgeMap[userId] = code ? { hasBadge: true, code } : emptyBadge();
  }
  return badgeMap;
}
function mapBadgeAssignments(states, userIds) {
  const badgeMap = Object.fromEntries(userIds.map((userId) => [userId, emptyBadge()]));
  for (const state of states) {
    const code = BADGE_CODE_BY_SLUG[state.badgeSlug];
    if (!code) continue;
    for (const holder of state.holders || []) {
      const userId = String(holder.userId);
      if (!Object.prototype.hasOwnProperty.call(badgeMap, userId)) continue;
      const current = badgeMap[userId];
      if (!current.hasBadge || getPriority(state.badgeSlug) < getPriority(
        SLUG_BY_CODE.get(current.code)
      )) {
        badgeMap[userId] = { hasBadge: true, code };
      }
    }
  }
  return badgeMap;
}
async function readBadgeMapFromMongo(userIds) {
  const objectIds = userIds
    .filter((userId) => mongoose.Types.ObjectId.isValid(userId))
    .map((userId) => new mongoose.Types.ObjectId(userId));
  if (objectIds.length === 0) return mapBadgeAssignments([], userIds);
  const [states, activeUsers] = await Promise.all([
    BadgeState.find({ "holders.userId": { $in: objectIds } })
      .select("badgeSlug holders.userId")
      .lean(),
    User.find({ _id: { $in: objectIds }, status: "ACTIVE" }).select("_id").lean(),
  ]);
  const activeUserIds = new Set(activeUsers.map((user) => String(user._id)));
  const activeUserStates = states.map((state) => ({
    ...state,
    holders: (state.holders || []).filter((holder) => activeUserIds.has(String(holder.userId))),
  }));
  return mapBadgeAssignments(activeUserStates, userIds);
}
export async function getUsersBadgeMap(userIds = []) {
  const normalizedIds = Array.from(
    new Set((userIds || []).filter(Boolean).map((id) => String(id)))
  );
  if (normalizedIds.length === 0) return {};
  try {
    let cached = await readBadgeMapFromRedis(normalizedIds);
    if (!cached) {
      const syncResult = await syncBadgesToRedis();
      if (syncResult.synced) cached = await readBadgeMapFromRedis(normalizedIds);
    }
    if (cached) return cached;
  } catch (error) {
    logCacheFallback(error);
  }
  return readBadgeMapFromMongo(normalizedIds);
}
export async function getUserBadges(userId) {
  if (!userId) return emptyBadge();
  const map = await getUsersBadgeMap([userId]);
  return map[String(userId)] || emptyBadge();
}
export async function getChampionsList() {
  const states = await BadgeState.find({})
    .select("badgeSlug maxHolders evaluationMetric lastEvaluatedDateKey holders")
    .lean();
  const holderIds = Array.from(
    new Set(states.flatMap((state) => (state.holders || []).map((holder) => String(holder.userId))))
  ).filter((userId) => mongoose.Types.ObjectId.isValid(userId));
  const users = holderIds.length
    ? await User.find({ _id: { $in: holderIds }, status: "ACTIVE" })
      .select("_id name username avatar")
      .lean()
    : [];
  const usersById = new Map(users.map((user) => [String(user._id), user]));
  const resolvedBadges = mapBadgeAssignments(states, holderIds);
  const statesBySlug = new Map(states.map((state) => [state.badgeSlug, state]));
  const orderedSlugs = [
    ...DEFAULT_BADGE_DEFINITIONS.map((definition) => definition.badgeSlug),
    ...states
      .map((state) => state.badgeSlug)
      .filter((slug) => !DEFAULT_BADGE_DEFINITIONS.some((definition) => definition.badgeSlug === slug)),
  ];
  return orderedSlugs.map((badgeSlug) => {
    const state = statesBySlug.get(badgeSlug);
    const holders = Array.isArray(state?.holders) ? state.holders : [];
    return {
      badgeSlug,
      badgeCode: BADGE_CODE_BY_SLUG[badgeSlug] || null,
      maxHolders: state?.maxHolders ?? 1,
      evaluationMetric: state?.evaluationMetric ?? null,
      lastEvaluatedDateKey: state?.lastEvaluatedDateKey ?? null,
      holders: holders.map((holder) => {
        const userId = String(holder.userId);
        const user = usersById.get(userId);
        const badge = resolvedBadges[userId] || emptyBadge();
        return {
          userId,
          rank: holder.rank,
          metricValue: holder.metricValue,
          sampleSize: holder.sampleSize ?? null,
          assignedDateKey: holder.assignedDateKey,
          user: user && badge.hasBadge && badge.code === BADGE_CODE_BY_SLUG[badgeSlug]
            ? {
              id: userId,
              name: user.name ?? null,
              username: user.username ?? null,
              avatar: user.avatar ?? null,
              badge,
            }
            : null,
        };
      }),
    };
  });
}
export async function revokeUserBadgeCache(userId) {
  if (!userId) return;
  await redis.hdel(REDIS_KEYS.ACTIVE_BY_USER, String(userId));
}
let cacheRecoveryScheduled = false;
redis.on("ready", () => {
  if (cacheRecoveryScheduled) return;
  cacheRecoveryScheduled = true;
  setImmediate(() => {
    cacheRecoveryScheduled = false;
    syncBadgesToRedis().catch((error) => {
      AppLogger.error("[Badges] Redis cache recovery after reconnect failed.", error, {
        component: "badge-cache",
      });
    });
  });
});
export { REDIS_KEYS };
```

## File: src/modules/profile/badges/badge.service.js
```javascript
import mongoose from "mongoose";
import { ApiError } from "../../../utils/ApiError.js";
import { AppLogger } from "../../../utils/logger.js";
import { runInTransaction } from "../../../utils/transaction.js";
import { User } from "../../../models/user.model.js";
import { BadgeState } from "./badgeState.model.js";
import { BadgeHistory } from "./badgeHistory.model.js";
import {
  BADGE_SLUGS,
  BADGE_HISTORY_EVENTS,
  COMPETITIVE_BADGE_PRIORITY,
  PREVIOUS_HOLDERS_LIMIT,
  getDhakaDateKey,
} from "./badge.config.js";
import { getUserBadges, invalidateBadgeCache, syncBadgesToRedis } from "./badge.redis.js";
import { withBadgeAllocationLock } from "./badge.lock.js";
import { buildBadgeStateDiff } from "./badge.allocation.js";
export async function getUserBadgeProfile(userId) {
  return getUserBadges(userId);
}
export async function getChampionsShowcase() {
  const { getChampionsList } = await import("./badge.redis.js");
  return getChampionsList();
}
export async function getRecentBadgeHistory({ limit = 20, badgeSlug = null } = {}) {
  const filter = badgeSlug ? { badgeSlug } : {};
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  return BadgeHistory.find(filter)
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .populate("toUserIds", "_id name username avatar")
    .populate("fromUserIds", "_id name username avatar")
    .lean();
}
export async function setManualBadgeHolders({
  badgeSlug = BADGE_SLUGS.ARCHITECT,
  userIds = [],
  maxHolders,
  metricValue = 0,
}) {
  if (badgeSlug !== BADGE_SLUGS.ARCHITECT) {
    throw new ApiError(400, "Only the Architect badge can be assigned manually.");
  }
  const lock = await withBadgeAllocationLock(async () => {
    const stateBySlug = new Map(
      (await BadgeState.find({})
        .select("badgeSlug maxHolders holders previousHolders lastEvaluatedDateKey")
        .lean())
        .map((state) => [state.badgeSlug, state])
    );
    const architectState = stateBySlug.get(BADGE_SLUGS.ARCHITECT);
    if (!architectState) throw new ApiError(404, "Architect badge state was not found.");
    const parsedMax = maxHolders === undefined || maxHolders === null
      ? architectState.maxHolders
      : Number(maxHolders);
    if (!Number.isInteger(parsedMax) || parsedMax < 1) {
      throw new ApiError(400, "maxHolders must be an integer >= 1.");
    }
    const uniqueIds = Array.from(new Set((userIds || []).filter(Boolean).map(String)));
    if (uniqueIds.length > 10 || uniqueIds.length > parsedMax) {
      throw new ApiError(400, "The Architect holder list exceeds its configured capacity.");
    }
    for (const userId of uniqueIds) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new ApiError(400, `Invalid userId: ${userId}`);
      }
    }
    const validUsers = uniqueIds.length
      ? await User.find({ _id: { $in: uniqueIds }, status: "ACTIVE" })
        .select("_id")
        .lean()
      : [];
    if (validUsers.length !== uniqueIds.length) {
      throw new ApiError(400, "All Architect holders must be active users.");
    }
    const now = new Date();
    const dateKey = getDhakaDateKey(now);
    const previousArchitectHolders = architectState.holders || [];
    const existingArchitectById = new Map(
      previousArchitectHolders.map((holder) => [String(holder.userId), holder])
    );
    const nextArchitectHolders = uniqueIds.map((userId, index) => {
      const previous = existingArchitectById.get(userId);
      return {
        userId: new mongoose.Types.ObjectId(userId),
        rank: index + 1,
        metricValue: previous ? previous.metricValue : Number(metricValue) || 0,
        sampleSize: previous?.sampleSize ?? null,
        assignedDateKey: previous?.assignedDateKey || dateKey,
        assignedAt: previous?.assignedAt || now,
      };
    });
    const protectedIds = new Set(uniqueIds);
    const updates = [];
    const history = [];
    let responseHolders = nextArchitectHolders;
    for (const state of stateBySlug.values()) {
      const nextHolders = state.badgeSlug === BADGE_SLUGS.ARCHITECT
        ? nextArchitectHolders
        : COMPETITIVE_BADGE_PRIORITY.includes(state.badgeSlug)
          ? (state.holders || [])
            .filter((holder) => !protectedIds.has(String(holder.userId)))
            .map((holder, index) => ({ ...holder, rank: index + 1 }))
          : null;
      if (nextHolders === null) continue;
      const diff = buildBadgeStateDiff(state, nextHolders, dateKey, now);
      if (state.badgeSlug === BADGE_SLUGS.ARCHITECT && diff.history) {
        diff.history.eventType = BADGE_HISTORY_EVENTS.MANUAL_SET;
      }
      if (state.badgeSlug === BADGE_SLUGS.ARCHITECT) {
        responseHolders = diff.holders;
      }
      const update = {
        holders: diff.holders,
        previousHolders: diff.previousHolders,
      };
      if (state.badgeSlug === BADGE_SLUGS.ARCHITECT) {
        update.maxHolders = parsedMax;
        update.lastEvaluatedDateKey = dateKey;
      }
      updates.push({
        updateOne: {
          filter: { _id: state._id },
          update: { $set: update },
        },
      });
      if (diff.history) history.push(diff.history);
    }
    await invalidateBadgeCache();
    await runInTransaction(async (session) => {
      await BadgeState.bulkWrite(updates, { session, ordered: true });
      if (history.length) {
        await BadgeHistory.insertMany(history, { session, ordered: true });
      }
    });
    let cacheSynced = false;
    try {
      const cacheResult = await syncBadgesToRedis({ lockHeld: true });
      cacheSynced = cacheResult.synced;
    } catch (error) {
      AppLogger.error("[Badges] Manual assignment persisted but cache refresh failed.", error, {
        component: "badge-allocation",
      });
    }
    return {
      badgeSlug: BADGE_SLUGS.ARCHITECT,
      maxHolders: parsedMax,
      holders: responseHolders,
      lastEvaluatedDateKey: dateKey,
      cacheSynced,
    };
  });
  if (!lock.acquired) {
    throw new ApiError(409, "Badge allocation is currently running; retry shortly.");
  }
  return lock.result;
}
export { PREVIOUS_HOLDERS_LIMIT };
```

## File: src/routes/index.js
```javascript
import express from "express";
import { authRouter } from "../modules/auth/auth.routes.js";
import { battleRouter } from "../modules/battle/battle.routes.js";
import { academicRouter } from "../modules/academic/academic.routes.js";
import { notificationRouter } from "../modules/notification/notification.routes.js";
import { userRouter } from "../modules/user/user.routes.js";
import { friendBattleRouter } from "../modules/battle-friend/battle-friend.routes.js";
import { leaderboardRouter } from "../modules/leaderboard/leaderboard.routes.js";
import adminRouter from "../modules/admin/admin.routes.js";
export const mainRouter = express.Router();
mainRouter.use('/auth', authRouter);
mainRouter.use('/battle', battleRouter);
mainRouter.use('/academic', academicRouter);
mainRouter.use('/notifications', notificationRouter);
mainRouter.use('/users', userRouter);
mainRouter.use('/friend-battles', friendBattleRouter);
mainRouter.use('/leaderboard', leaderboardRouter);
mainRouter.use('/admin', adminRouter); // Add this line
```

## File: src/services/streak.service.js
```javascript
import { BattleReport } from "../models/battleReport.model.js";
import { BATTLE_TIMEZONE } from "../modules/battle/battle.constants.js";
import { calculateStreak } from "../utils/streak.js";
const MAX_STREAK_UPDATE_ATTEMPTS = 8;
export const StreakService = {
    async recordActivity(userId, activityDate = new Date()) {
        // NEW CODE:
        try {
            await BattleReport.updateOne(
                { user_id: userId },
                {
                    $setOnInsert: {
                        user_id: userId,
                        streak: {
                            currentStreak: 0,
                            longest_streak: 0,
                            lastMatchDate: null,
                            timezone: BATTLE_TIMEZONE
                        }
                    }
                },
                { upsert: true }
            );
        } catch (error) {
            if (error?.code !== 11000 || !await BattleReport.exists({ user_id: userId })) {
                throw error;
            }
        }
        for (let attempt = 0; attempt < MAX_STREAK_UPDATE_ATTEMPTS; attempt += 1) {
            const report = await BattleReport.findOne({ user_id: userId })
                .select("streak")
                .lean();
            if (!report) throw new Error("Could not load the activity streak report.");
            const previous = report.streak || {};
            const next = calculateStreak(previous, activityDate, BATTLE_TIMEZONE);
            const previousCurrentStreak = Number(previous.currentStreak);
            const result = await BattleReport.updateOne(
                {
                    user_id: userId,
                    "streak.lastMatchDate": previous.lastMatchDate ?? null,
                    "streak.currentStreak": Number.isFinite(previousCurrentStreak)
                        ? previousCurrentStreak
                        : { $exists: false }
                },
                {
                    $set: {
                        "streak.currentStreak": next.currentStreak,
                        "streak.longest_streak": next.longest_streak,
                        "streak.lastMatchDate": next.lastMatchDate,
                        "streak.timezone": next.timezone
                    }
                }
            );
            if (result.matchedCount === 1) return next;
        }
        throw new Error("Could not record activity streak after concurrent update retries.");
    }
};
```

## File: src/socket/index.js
```javascript
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import Redis from "ioredis";
import { dbConfig, serverConfig } from "../config/env.js";
import { AppLogger } from "../utils/logger.js";
import { authenticateAccessToken } from "../modules/auth/authenticateAccessToken.js";
import { claimBattleSocket } from "../modules/battle/battle.socket.js";
import { registerBattleSocketHandlers } from "../modules/battle/battle.socket.js";
import { NotificationService } from "../modules/notification/notification.service.js";
import { ChatService } from "../modules/chat/chat.service.js";
import { CHAT_CONFIG } from "../modules/chat/chat.constants.js";
import { shutdownState } from "../../shutdownState.js";
let battleNamespace;
let notificationNamespace;
let chatNamespace;
const socketHandshakeError = (message, code, retryable) => {
    const error = new Error(message);
    error.data = { code, retryable };
    return error;
};
export const getBattleNamespace = () => {
    if (!battleNamespace) {
        throw new Error("Battle Socket.IO namespace has not been initialized.");
    }
    return battleNamespace;
};
export const getNotificationNamespace = () => {
    if (!notificationNamespace) throw new Error("Notification namespace has not been initialized.");
    return notificationNamespace;
};
export const getChatNamespace = () => {
    if (!chatNamespace) throw new Error("Chat Socket.IO namespace has not been initialized.");
    return chatNamespace;
};
const createRedisClient = (name) => {
    const client = new Redis(dbConfig.redis.url, {
        connectionName: `khelba-socket-${name}`,
        connectTimeout: 5000,
        maxRetriesPerRequest: null,
        retryStrategy: (times) => Math.min(times * 100, 2000)
    });
    client.on("error", (error) => {
        AppLogger.error("Socket.IO Redis adapter connection error", error, {
            component: "socket-redis-adapter",
            client: name
        });
    });
    return client;
};
export const createSocketServer = async (httpServer) => {
    const pubClient = createRedisClient("publisher");
    const subClient = createRedisClient("subscriber");
    try {
        let readinessTimeout;
        try {
            await Promise.race([
                Promise.all([pubClient.ping(), subClient.ping()]),
                new Promise((_, reject) => {
                    readinessTimeout = setTimeout(
                        () => reject(new Error("Socket.IO Redis adapter readiness timed out.")),
                        10000
                    );
                })
            ]);
        } finally {
            clearTimeout(readinessTimeout);
        }
        const io = new Server(httpServer, {
            cors: {
                origin: (origin, callback) => {
                    if (!origin || serverConfig.allowedOrigins.includes(origin)) {
                        callback(null, true);
                        return;
                    }
                    callback(new Error("Origin is not allowed."));
                },
                credentials: true,
                methods: ["GET", "POST"]
            },
            allowRequest: (request, callback) => {
                const origin = request.headers.origin;
                const allowed = !origin || serverConfig.allowedOrigins.includes(origin);
                callback(allowed ? null : "Origin is not allowed.", allowed);
            },
            pingInterval: 25000,
            pingTimeout: 20000,
            connectTimeout: 10000,
            maxHttpBufferSize: 1_000_000
        });
        io.adapter(createAdapter(pubClient, subClient));
        const battle = io.of("/battle");
        battleNamespace = battle;
        const authenticateSocket = async (socket, next) => {
            if (shutdownState.isShuttingDown) {
                return next(new Error("Server is shutting down."));
            }
            try {
                const authorization = socket.handshake.headers?.authorization;
                const bearerToken = typeof authorization === "string"
                    ? /^Bearer\s+(\S+)$/i.exec(authorization)?.[1]
                    : undefined;
                const token = socket.handshake.auth?.accessToken || bearerToken;
                if (!token) {
                    return next(new Error("Authentication failed: Missing token."));
                }
                const authenticated = await authenticateAccessToken(token);
                socket.data.user = authenticated.user;
                await socket.join(authenticated.user._id);
                if (socket.nsp.name === "/battle") {
                    try {
                        await claimBattleSocket(socket, battle);
                    } catch (error) {
                        await socket.leave(authenticated.user._id);
                        throw error;
                    }
                }
                return next();
            } catch (error) {
                if (error.code === "BATTLE_SOCKET_IN_USE") {
                    return next(error);
                }
                if (!(error instanceof Error) || !("statusCode" in error) || error.statusCode >= 500) {
                    AppLogger.error("Battle socket authentication dependency failed", error, {
                        component: "battle-socket-auth"
                    });
                    return next(socketHandshakeError(
                        "Authentication is temporarily unavailable.",
                        "SOCKET_AUTH_TEMPORARY",
                        true
                    ));
                }
                return next(socketHandshakeError("Authentication failed.", "AUTHENTICATION_FAILED", false));
            }
        };
        battle.use(authenticateSocket);
        registerBattleSocketHandlers(battle);
        const notifications = io.of("/notifications");
        notificationNamespace = notifications;
        notifications.use(authenticateSocket);
        notifications.on("connection", (socket) => {
            const userId = String(socket.data.user._id);
            socket.join(userId);
            NotificationService.list(userId)
                .then((items) => socket.emit("notification:snapshot", items))
                .catch((error) => AppLogger.error("Notification snapshot failed", error, {
                    component: "notification-socket", userId
                }));
            socket.on("notification:seen", (ids, acknowledge) => {
                NotificationService.markSeen(userId, Array.isArray(ids) ? ids : null)
                    .then((result) => typeof acknowledge === "function" && acknowledge({ success: true, ...result }))
                    .catch((error) => typeof acknowledge === "function" && acknowledge({ success: false, message: error.message }));
            });
        });
        const chat = io.of("/chat");
        chatNamespace = chat;
        chat.use(authenticateSocket);
        chat.on("connection", (socket) => {
            const userId = String(socket.data.user._id);
            socket.emit("chat:config", {
                maxMessageLength: CHAT_CONFIG.MAX_MESSAGE_LENGTH,
                messagesPerMinute: CHAT_CONFIG.RATE_LIMIT,
                historyLimit: CHAT_CONFIG.HISTORY_LIMIT
            });
            const sendError = (acknowledge, error) => {
                AppLogger.error(error)
                const response = {
                    success: false,
                    statusCode: error.statusCode || 500,
                    message: error.statusCode && error.statusCode < 500
                        ? error.message
                        : "Chat request could not be processed."
                };
                if (typeof acknowledge === "function") acknowledge(response);
                else socket.emit("chat:error", response);
            };
            socket.on("chat:open", async (payload, acknowledge) => {
                const otherUserId = String(payload?.userId || "");
                try {
                    if (socket.data.chatUserId && socket.data.chatUserId !== String(otherUserId)) {
                        await ChatService.clearPresence(userId, socket.data.chatUserId);
                    }
                    await ChatService.setPresence(userId, otherUserId);
                    socket.data.chatUserId = otherUserId;
                    const messages = await ChatService.snapshot(userId, otherUserId);
                    socket.emit("chat:snapshot", { userId: otherUserId, messages });
                    if (typeof acknowledge === "function") acknowledge({ success: true });
                } catch (error) {
                    if (socket.data.chatUserId === otherUserId) {
                        await ChatService.clearPresence(userId, otherUserId);
                        socket.data.chatUserId = undefined;
                    }
                    sendError(acknowledge, error);
                }
            });
            socket.on("chat:close", async (payload) => {
                await ChatService.clearPresence(userId, payload?.userId);
                if (!payload?.userId || socket.data.chatUserId === String(payload.userId)) {
                    socket.data.chatUserId = undefined;
                }
            });
            socket.on("chat:presence", async (payload) => {
                try {
                    const otherUserId = payload?.userId;
                    await ChatService.setPresence(userId, otherUserId);
                    socket.data.chatUserId = String(otherUserId);
                } catch (error) {
                    AppLogger.warn("Chat presence refresh failed", {
                        component: "chat-socket",
                        userId,
                        error: error.message
                    });
                }
            });
            socket.on("disconnect", () => {
                ChatService.clearPresence(userId, socket.data.chatUserId).catch(() => {});
            });
            socket.on("chat:send", async (payload, acknowledge) => {
                try {
                    const recipientId = payload?.recipientId;
                    const message = await ChatService.send(userId, recipientId, payload?.text);
                    const event = {
                        conversationUserId: userId,
                        ...message,
                        sender: String(message.sender)
                    };
                    chat.to(userId).to(String(recipientId)).emit("chat:message", event);
                    if (typeof acknowledge === "function") acknowledge({ success: true, message: event });
                } catch (error) {
                    sendError(acknowledge, error);
                }
            });
            socket.on("chat:typing", async (payload) => {
                try {
                    const recipientId = String(payload?.recipientId || "");
                    if (!recipientId || !(await ChatService.isFriend?.(userId, recipientId))) return;
                    chat.to(recipientId).emit("chat:typing", {
                        userId,
                        isTyping: payload?.isTyping === true
                    });
                } catch (error) {
                    AppLogger.warn("Chat typing relay failed", {
                        component: "chat-socket",
                        userId,
                        error: error.message
                    });
                }
            });
        });
        AppLogger.info("Socket.IO Redis adapter is ready", {
            component: "socket-server",
            namespace: battle.name
        });
        return {
            io,
            battle,
            close: async () => {
                await new Promise((resolve) => io.close(resolve));
                battleNamespace = undefined;
                notificationNamespace = undefined;
                chatNamespace = undefined;
                const results = await Promise.allSettled([pubClient.quit(), subClient.quit()]);
                const errors = results
                    .filter((result) => result.status === "rejected")
                    .map((result) => result.reason);
                if (errors.length) {
                    throw new AggregateError(errors, "Socket.IO Redis adapter clients failed to close cleanly.");
                }
            }
        };
    } catch (error) {
        battleNamespace = undefined;
        chatNamespace = undefined;
        pubClient.disconnect();
        subClient.disconnect();
        throw error;
    }
};
```

## File: src/workers/handlers/email.handler.js
```javascript
import nodemailer from "nodemailer";
import { AppLogger } from "../../utils/logger.js";
import { mailConfig } from "../../config/env.js";
const emailUser = mailConfig.smtp.user;
const emailPass = mailConfig.smtp.pass;
const emailFrom = mailConfig.from;
const COMPONENT_NAME = "email-handler";
// ==========================================
// 1. PRIMARY: Resend (High Deliverability)
// ==========================================
const createResendTransport = () => {
    if (!process.env.RESEND_API_KEY) return null;
    return nodemailer.createTransport({
        host: "smtp.resend.com",
        secure: true,
        auth: {
            user: "resend", // Resend uses "resend" as the username
            pass: process.env.RESEND_API_KEY
        },
        pool: true,
        maxConnections: 2,
        maxMessages: 100,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
    });
};
// ==========================================
// 2. FALLBACK: Gmail (Reliable Backup)
// ==========================================
const createGmailTransport = () => {
    return nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: emailUser,
            pass: emailPass,
        },
        pool: true,
        maxConnections: 2,
        maxMessages: 50,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
    });
};
const primaryTransport = createResendTransport();
const fallbackTransport = createGmailTransport();
if (primaryTransport) {
    AppLogger.info("Primary Email Transport: Resend (Active)", { component: COMPONENT_NAME });
} else {
    AppLogger.warn("Primary Email Transport: Resend (Disabled - No API Key). Using Gmail only.", { component: COMPONENT_NAME });
}
// ==========================================
// 3. FALLBACK LOGIC
// ==========================================
const sendWithFallback = async (mailOptions) => {
    // Try Primary (Resend) first
    if (primaryTransport) {
        try {
            return await primaryTransport.sendMail(mailOptions);
        } catch (error) {
            AppLogger.warn("Primary email transport failed. Attempting fallback...", { 
                component: COMPONENT_NAME, 
                error: error.message 
            });
            // Fall through to Gmail
        }
    }
    // Fallback to Gmail
    if (fallbackTransport) {
        return await fallbackTransport.sendMail(mailOptions);
    }
    throw new Error("All email transports are unavailable.");
};
// ==========================================
// 4. BEAUTIFUL HTML TEMPLATES
// ==========================================
const baseTemplate = (title, preheader, content) => `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
    <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f4f4f7;">
        <tr>
            <td align="center" style="padding: 40px 0;">
                <table role="presentation" style="width: 100%; max-width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                    <!-- Header -->
                    <tr>
                        <td style="background-color: #111827; padding: 30px; text-align: center;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">Khelba</h1>
                            <p style="margin: 8px 0 0; color: #9ca3af; font-size: 14px;">${preheader}</p>
                        </td>
                    </tr>
                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px 30px; color: #374151; font-size: 16px; line-height: 1.6;">
                            ${content}
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f9fafb; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                            <p style="margin: 0; color: #6b7280; font-size: 12px;">
                                &copy; ${new Date().getFullYear()} Khelba. All rights reserved.<br>
                                If you didn't request this, please ignore this email.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
`;
const getVerificationHtml = (url) => baseTemplate(
    "Verify Your Email",
    "Welcome to the arena!",
    `
    <h2 style="margin: 0 0 20px; color: #111827; font-size: 22px;">Welcome to Khelba! 🎉</h2>
    <p style="margin: 0 0 24px;">You're just one step away from joining the ultimate quiz battle arena. To secure your account, please verify your email address by clicking the button below.</p>
    <table role="presentation" style="width: 100%; margin: 30px 0; border-collapse: collapse;">
        <tr>
            <td align="center">
                <a href="${url}" target="_blank" style="display: inline-block; background-color: #111827; color: #ffffff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
                    Verify My Email
                </a>
            </td>
        </tr>
    </table>
    <p style="margin: 0; color: #6b7280; font-size: 14px;">
        <strong>Link expires in 15 minutes.</strong><br>
        If the button doesn't work, copy and paste this link into your browser:<br>
        <span style="word-break: break-all; color: #4f46e5;">${url}</span>
    </p>
    `
);
const getResetHtml = (url) => baseTemplate(
    "Reset Your Password",
    "Account Security",
    `
    <h2 style="margin: 0 0 20px; color: #111827; font-size: 22px;">Password Reset Request 🔒</h2>
    <p style="margin: 0 0 24px;">We received a request to reset the password for your Khelba account. Click the button below to choose a new password.</p>
    <table role="presentation" style="width: 100%; margin: 30px 0; border-collapse: collapse;">
        <tr>
            <td align="center">
                <a href="${url}" target="_blank" style="display: inline-block; background-color: #111827; color: #ffffff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
                    Reset Password
                </a>
            </td>
        </tr>
    </table>
    <p style="margin: 0; color: #6b7280; font-size: 14px;">
        <strong>Link expires in 15 minutes.</strong><br>
        If you didn't request this, you can safely ignore this email. Your password will remain unchanged.
    </p>
    `
);
// ==========================================
// 5. EXPORTED FUNCTIONS
// ==========================================
export const sendVerificationEmail = async ({ email, verificationUrl } = {}) => {
    if (!email || !email.includes("@")) {
        throw new Error(`Invalid recipient address provided: "${email}"`);
    }
    if (!verificationUrl || !verificationUrl.startsWith("http")) {
        throw new Error("Invalid verification URL provided.");
    }
    const maskedEmail = email.replace(/(?<=.).(?=.*@)/g, "*");
    // or 'onboarding@resend.dev' if you are just testing.
    const mailOptions = {
        from: emailFrom,
        to: email,
        subject: "Verify Your Email Address - Khelba",
        text: `Welcome to Khelba!\n\nPlease verify your email address by copying and pasting this link into your browser:\n\n${verificationUrl}\n\nThis link expires in 15 minutes.`,
        html: getVerificationHtml(verificationUrl)
    };
    try {
        const info = await sendWithFallback(mailOptions);
        AppLogger.info("Verification email delivered successfully", {
            component: COMPONENT_NAME,
            messageId: info.messageId,
            recipient: maskedEmail,
        });
        return info;
    } catch (error) {
        AppLogger.error("Mailer encountered a delivery execution failure for verification", error, {
            component: COMPONENT_NAME,
            recipient: maskedEmail,
        });
        throw error;
    }
};
export const sendPasswordResetEmail = async ({ email, resetUrl } = {}) => {
    if (!email || !email.includes("@")) {
        throw new Error(`Invalid recipient address provided: "${email}"`);
    }
    if (!resetUrl || !resetUrl.startsWith("http")) {
        throw new Error("Invalid reset URL provided.");
    }
    const maskedEmail = email.replace(/(?<=.).(?=.*@)/g, "*");
    const mailOptions = {
        from: emailFrom,
        to: email,
        subject: "Reset Your Password - Khelba",
        text: `Reset Password: \n\nSubmit reset password verification by copying and pasting this link into your browser:\n\n${resetUrl}\n\nThis link expires in 15 minutes.`,
        html: getResetHtml(resetUrl)
    };
    try {
        const info = await sendWithFallback(mailOptions);
        AppLogger.info("Password reset email delivered successfully", {
            component: COMPONENT_NAME,
            messageId: info.messageId,
            recipient: maskedEmail,
        });
        return info;
    } catch (error) {
        AppLogger.error("Mailer encountered a delivery execution failure for password reset", error, {
            component: COMPONENT_NAME,
            recipient: maskedEmail,
        });
        throw error;
    }
};
```

## File: src/workers/worker.js
```javascript
import { Worker } from "bullmq";
import { serverConfig } from "../config/env.js";
import { AppLogger } from "../utils/logger.js";
// UPDATED: Import the specific connection functions for the Triple DB architecture
import { connectMainDB, connectMcqDB, connectCqDB, closeDB } from "../config/db.js";
import { QUEUE_NAME, redisConnectionOptions } from "../config/queue.js";
import { JobRegistry } from "./jobRegistry.js";
import { decryptQueuePayload } from "../utils/queuePayload.js";
import { closeBattleEmitter, initializeBattleEmitter } from "./handlers/battle/socketEmitter.js";
import { shutdownTelemetry } from "../observability.js";
let worker = null;
let isShuttingDown = false;
const startWorkerEnvironment = async () => {
    const mainDatabaseConnected = await connectMainDB();
    if (!mainDatabaseConnected || isShuttingDown) return;
    await Promise.all([connectMcqDB(), connectCqDB()]);
    if (isShuttingDown) return;
    await initializeBattleEmitter();
    worker = new Worker(
        QUEUE_NAME,
        async (job) => {
            const { name, data } = job;
            if (!name) {
                throw new Error(`Job ID ${job.id} rejected: Missing required job name.`);
            }
            try {
                const processJob = JobRegistry.getProcessor(name);
                const payload = data?.encryptedPayload
                    ? await decryptQueuePayload(data.encryptedPayload)
                    : data;
                await processJob(payload, job);
            } catch (error) {
                AppLogger.error("Task execution pipeline failure", error, {
                    jobId: job.id,
                    jobName: name
                });
                throw error;
            }
        },
        {
            connection: redisConnectionOptions,
            concurrency: serverConfig.worker.concurrency || 1,
            lockDuration: serverConfig.worker.lockDurationMS || 30000,
            limiter: serverConfig.worker.limitMax ? {
                max: serverConfig.worker.limitMax,
                duration: serverConfig.worker.limitDurationMS || 1000
            } : undefined
        }
    );
    worker.on("active", (job) => {
        AppLogger.info("Job processing started", { jobId: job.id, jobName: job.name });
    });
    worker.on("completed", (job) => {
        AppLogger.info("Job execution completed successfully", { jobId: job.id, jobName: job.name });
    });
    worker.on("failed", (job, err) => {
        AppLogger.error("Job execution pipeline hard fault", err, {
            jobId: job?.id,
            jobName: job?.name,
            attemptsMade: job?.attemptsMade
        });
    });
    worker.on("stalled", (jobId, prev) => {
        AppLogger.warn("Job has stalled and will be re-processed", { jobId, previousState: prev });
    });
    worker.on("error", (err) => {
        AppLogger.error("BullMQ internal connection or operational failure", err);
    });
    await worker.waitUntilReady();
    AppLogger.info("Infrastructure worker process context fully online", {
        service: serverConfig.serviceName,
        queueName: QUEUE_NAME
    });
};
const initiateGracefulShutdown = async (signal) => {
    if (isShuttingDown) {
        AppLogger.warn(`Shutdown already in progress. Ignoring duplicate signal: ${signal}`);
        return;
    }
    isShuttingDown = true;
    AppLogger.info(`System termination instruction caught via ${signal}. Safe closure initiated...`);
    const forceKillTimeout = setTimeout(() => {
        AppLogger.fatal("Worker graceful shutdown exceeded its hard limit.", new Error("Worker shutdown timed out."));
        process.exit(1);
    }, 25000);
    try {
        if (worker) {
            await worker.close();
            AppLogger.info("BullMQ worker instance closed cleanly.");
        }
        await closeBattleEmitter();
        await closeDB(); // Gracefully closes ALL THREE DBs
        clearTimeout(forceKillTimeout);
        await shutdownTelemetry();
        process.exit(0);
    } catch (error) {
        clearTimeout(forceKillTimeout);
        AppLogger.error("Error occurred during graceful worker shutdown sequence", error);
        await shutdownTelemetry().catch((telemetryError) => {
            AppLogger.error("OpenTelemetry shutdown failed", telemetryError);
        });
        process.exit(1);
    }
};
process.on("SIGTERM", () => initiateGracefulShutdown("SIGTERM"));
process.on("SIGINT", () => initiateGracefulShutdown("SIGINT"));
process.on("unhandledRejection", (reason) => {
    AppLogger.fatal("Unhandled worker promise rejection", reason, { component: "worker" });
    initiateGracefulShutdown("UNHANDLED_REJECTION");
});
process.on("uncaughtException", (error) => {
    AppLogger.fatal("Uncaught worker exception", error, { component: "worker" });
    initiateGracefulShutdown("UNCAUGHT_EXCEPTION");
});
startWorkerEnvironment().catch((err) => {
    AppLogger.error("Bootstrap sequence hard crash during worker initialization", err);
    shutdownTelemetry()
        .catch((telemetryError) => {
            AppLogger.error("OpenTelemetry shutdown failed", telemetryError);
        })
        .finally(() => process.exit(1));
});
```

## File: src/observability.js
```javascript
import "dotenv/config";
// Default to a no-op function to prevent crashes if OTEL is disabled
let sdkShutdown = async () => {};
// CRITICAL 1GB RAM OPTIMIZATION:
// Only load OpenTelemetry packages if it is explicitly NOT disabled.
// This prevents ~80MB+ of memory overhead on the Azure B1s VM.
if (process.env.OTEL_SDK_DISABLED !== 'true') {
    const { NodeSDK } = await import("@opentelemetry/sdk-node");
    const { OTLPLogExporter } = await import("@opentelemetry/exporter-logs-otlp-http");
    const { OTLPMetricExporter } = await import("@opentelemetry/exporter-metrics-otlp-http");
    const { HttpInstrumentation } = await import("@opentelemetry/instrumentation-http");
    const { PinoInstrumentation } = await import("@opentelemetry/instrumentation-pino");
    const { RuntimeNodeInstrumentation } = await import("@opentelemetry/instrumentation-runtime-node");
    const { BatchLogRecordProcessor } = await import("@opentelemetry/sdk-logs");
    const { PeriodicExportingMetricReader } = await import("@opentelemetry/sdk-metrics");
    const sdk = new NodeSDK({
        serviceName: process.env.OTEL_SERVICE_NAME || process.env.PROCESS_TYPE || "khelba",
        logRecordProcessors: [
            new BatchLogRecordProcessor({
                exporter: new OTLPLogExporter()
            })
        ],
        metricReaders: [
            new PeriodicExportingMetricReader({
                exporter: new OTLPMetricExporter(),
                exportIntervalMillis: 10000
            })
        ],
        instrumentations: [
            new HttpInstrumentation(),
            new PinoInstrumentation({ disableLogSending: false }),
            new RuntimeNodeInstrumentation()
        ]
    });
    sdk.start();
    sdkShutdown = () => sdk.shutdown();
}
export const shutdownTelemetry = sdkShutdown;
```

## File: src/telemetry-preload.js
```javascript
import "dotenv/config";
// CRITICAL 1GB RAM OPTIMIZATION:
// If OTEL is disabled, don't even load the instrumentation hook.
// This prevents Node.js from loading the @opentelemetry/instrumentation package entirely.
if (process.env.OTEL_SDK_DISABLED !== 'true') {
    const { register } = await import("node:module");
    const path = await import("node:path");
    const { pathToFileURL } = await import("node:url");
    const cwd = process.cwd();
    const parentUrl = pathToFileURL(cwd.endsWith(path.sep) ? cwd : `${cwd}${path.sep}`);
    register("@opentelemetry/instrumentation/hook.mjs", parentUrl);
    await import("./observability.js");
}
```

## File: Dockerfile
```dockerfile
# Stage 1: Shared Base Environment
FROM node:22-alpine AS base
WORKDIR /app
COPY package*.json ./

# Stage 2: Development Stage (Used locally by Docker Compose)
FROM base AS development
RUN npm ci --omit=dev
COPY . .
CMD ["npm", "start"]

# Stage 3: Production Dependency Isolator
FROM base AS build
RUN npm ci --omit=dev

# Stage 4: Final Lean Production Image
FROM node:22-alpine AS production
WORKDIR /app
USER node

# Copy project files and sanitized node_modules
COPY --chown=node:node package*.json ./
COPY --chown=node:node . .
COPY --chown=node:node --from=build /app/node_modules ./node_modules

# Smart entrypoint: Starts the worker if PROCESS_TYPE=job_worker, otherwise starts the API server.
# We also removed the --import telemetry-preload.js flag to save startup time and memory. 
# Telemetry is strictly controlled by OTEL_SDK_DISABLED=true in your .env.
CMD ["sh", "-c", "if [ \"$PROCESS_TYPE\" = \"job_worker\" ]; then node src/workers/start.js; else node server.js; fi"]
```

## File: src/config/db.js
```javascript
import mongoose from "mongoose";
import { AppLogger } from "../utils/logger.js";
import { dbConfig } from "./env.js";
const mainConnectionOptions = {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 30000,
    maxIdleTimeMS: 30000,
    minPoolSize: 2,
    maxPoolSize: 20,
};
const secondaryConnectionOptions = {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 30000,
    maxIdleTimeMS: 30000,
    minPoolSize: 1,
    maxPoolSize: 10,
};
const RETRY_INITIAL_DELAY_MS = 1000;
const RETRY_MAX_DELAY_MS = 30000;
let shuttingDown = false;
mongoose.set("bufferTimeoutMS", 1000);
export const mcqConnection = dbConfig.mongo.mcqUri
    ? mongoose.createConnection()
    : null;
export const cqConnection = dbConfig.mongo.cqUri
    ? mongoose.createConnection()
    : null;
const records = {
    main: {
        connection: mongoose.connection,
        uri: dbConfig.mongo.mainUri,
        options: mainConnectionOptions,
        connect: () => mongoose.connect(dbConfig.mongo.mainUri, mainConnectionOptions),
        attempts: 0,
        lastConnectedAt: null,
        lastError: null,
        inFlight: null,
        retryLoop: null,
    },
    mcq: {
        connection: mcqConnection,
        uri: dbConfig.mongo.mcqUri,
        options: secondaryConnectionOptions,
        attempts: 0,
        lastConnectedAt: null,
        lastError: null,
        inFlight: null,
        retryLoop: null,
        connect() {
            return mcqConnection.openUri(this.uri, this.options);
        },
    },
    cq: {
        connection: cqConnection,
        uri: dbConfig.mongo.cqUri,
        options: secondaryConnectionOptions,
        attempts: 0,
        lastConnectedAt: null,
        lastError: null,
        inFlight: null,
        retryLoop: null,
        connect() {
            return cqConnection.openUri(this.uri, this.options);
        },
    },
};
const componentNames = {
    main: "MongoDB",
    mcq: "MongoDB-MCQ",
    cq: "MongoDB-CQ",
};
for (const [name, record] of Object.entries(records)) {
    if (!record.connection) continue;
    record.connection.on("error", (error) => {
        record.lastError = error?.name || "MongoDB connection error";
        AppLogger.error(`${name.toUpperCase()} database connection error.`, error, {
            component: componentNames[name],
        });
    });
    record.connection.on("connected", () => {
        record.lastConnectedAt = new Date().toISOString();
        record.lastError = null;
        AppLogger.info(`${name.toUpperCase()} database connection established.`, {
            component: componentNames[name],
        });
    });
    record.connection.on("disconnected", () => {
        AppLogger.warn(`${name.toUpperCase()} database connection disconnected.`, {
            component: componentNames[name],
        });
    });
}
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const getRetryDelay = (attempt) => {
    const backoff = Math.min(
        RETRY_INITIAL_DELAY_MS * (2 ** Math.max(0, attempt - 1)),
        RETRY_MAX_DELAY_MS
    );
    return Math.min(
        RETRY_MAX_DELAY_MS,
        Math.round(backoff * (0.8 + Math.random() * 0.4))
    );
};
const waitForConnectionEvent = (connection, eventName) => new Promise((resolve, reject) => {
    let timer;
    const cleanup = () => {
        clearTimeout(timer);
        connection.removeListener("connected", onConnected);
        connection.removeListener("disconnected", onDisconnected);
        connection.removeListener("error", onError);
    };
    const onConnected = () => {
        cleanup();
        resolve(true);
    };
    const onDisconnected = () => {
        if (eventName !== "disconnected") return;
        cleanup();
        resolve(false);
    };
    const onError = (error) => {
        cleanup();
        reject(error);
    };
    connection.on("connected", onConnected);
    connection.on("disconnected", onDisconnected);
    connection.on("error", onError);
    timer = setTimeout(() => {
        cleanup();
        reject(new Error("Timed out waiting for MongoDB connection state to change."));
    }, 15000);
    if (eventName === "connected" && connection.readyState === 1) onConnected();
    if (eventName === "disconnected" && connection.readyState === 0) onDisconnected();
});
const connectOnce = async (name) => {
    const record = records[name];
    if (!record.uri || !record.connection) {
        return false;
    }
    if (record.connection.readyState === 1) {
        return true;
    }
    if (record.inFlight) {
        return record.inFlight;
    }
    if (record.connection.readyState === 2) {
        const connectionAttempt = waitForConnectionEvent(record.connection, "connected");
        record.inFlight = connectionAttempt.finally(() => {
            record.inFlight = null;
        });
        return record.inFlight;
    }
    if (record.connection.readyState === 3) {
        await waitForConnectionEvent(record.connection, "disconnected");
        return connectOnce(name);
    }
    record.attempts += 1;
    record.inFlight = record.connect()
        .then(() => {
            record.lastConnectedAt = new Date().toISOString();
            record.lastError = null;
            return true;
        })
        .catch(async (error) => {
            record.lastError = error?.name || "MongoDB connection error";
            if (record.connection.readyState === 0 && record.connection.getClient()) {
                await record.connection.close(true);
            }
            throw error;
        })
        .finally(() => {
            record.inFlight = null;
        });
    return record.inFlight;
};
const retryUntilConnected = (name) => {
    const record = records[name];
    if (record.retryLoop || !record.uri || !record.connection) {
        return record.retryLoop;
    }
    record.retryLoop = (async () => {
        let delay = getRetryDelay(record.attempts);
        while (!shuttingDown && record.connection.readyState !== 1) {
            await wait(delay);
            if (shuttingDown || record.connection.readyState === 1) break;
            try {
                await connectOnce(name);
            } catch (error) {
                delay = getRetryDelay(record.attempts);
                AppLogger.warn(`${name.toUpperCase()} database is unavailable; retrying automatically.`, {
                    component: componentNames[name],
                    attempt: record.attempts,
                    retryInMs: delay,
                    errorName: error?.name,
                });
            }
        }
    })().finally(() => {
        record.retryLoop = null;
    });
    return record.retryLoop;
};
const connectSecondaryDB = async (name) => {
    const record = records[name];
    if (!record.connection) {
        AppLogger.warn(`${name.toUpperCase()} database URI is not configured; models use the main database.`, {
            component: componentNames[name],
        });
        return;
    }
    try {
        await connectOnce(name);
    } catch (error) {
        AppLogger.warn(`${name.toUpperCase()} database is unavailable; the service will continue and retry in the background.`, {
            component: componentNames[name],
            errorName: error?.name,
        });
        retryUntilConnected(name);
    }
};
export const connectMainDB = async () => {
    if (!records.main.uri) {
        throw new Error("MONGODB_MAIN_URI or MONGODB_URI must be configured.");
    }
    while (!shuttingDown) {
        try {
            await connectOnce("main");
            AppLogger.info("Main database connection established.", { component: "MongoDB" });
            return true;
        } catch (error) {
            const delay = getRetryDelay(records.main.attempts);
            AppLogger.error("Main database is unavailable; retrying automatically.", error, {
                component: "MongoDB",
                attempt: records.main.attempts,
                retryInMs: delay,
            });
            await wait(delay);
        }
    }
    return false;
};
export const connectMcqDB = () => connectSecondaryDB("mcq");
export const connectCqDB = () => connectSecondaryDB("cq");
export const connectDB = async () => {
    await connectMainDB();
    await Promise.all([connectMcqDB(), connectCqDB()]);
};
const readyStateNames = ["disconnected", "connected", "connecting", "disconnecting"];
const getConnectionStatus = async (name) => {
    const record = records[name];
    if (!record.connection || !record.uri) {
        return {
            name,
            status: "not_configured",
            readyState: "not_configured",
            attempts: 0,
            lastConnectedAt: null,
            lastError: null,
        };
    }
    const readyState = readyStateNames[record.connection.readyState] || "unknown";
    let status = readyState;
    let lastError = record.lastError;
    if (readyState === "connected") {
        let timeout;
        try {
            await Promise.race([
                record.connection.db.admin().command({ ping: 1 }),
                new Promise((_, reject) => {
                    timeout = setTimeout(() => reject(new Error("Database health check timed out.")), 4000);
                }),
            ]);
            status = "connected";
        } catch (error) {
            status = "disconnected";
            lastError = error?.name || "Database health check failed";
        } finally {
            clearTimeout(timeout);
        }
    }
    return {
        name,
        status,
        readyState,
        attempts: record.attempts,
        lastConnectedAt: record.lastConnectedAt,
        lastError,
    };
};
export const getMongoConnectionHealth = async () => Promise.all(
    Object.keys(records).map((name) => getConnectionStatus(name))
);
export const retryMongoConnection = async (name) => {
    const record = records[name];
    if (!record) {
        throw new Error("Unknown MongoDB connection.");
    }
    if (!record.uri || !record.connection) {
        return getConnectionStatus(name);
    }
    connectOnce(name).catch((error) => {
        AppLogger.warn(`Admin-triggered ${name.toUpperCase()} database retry failed.`, {
            component: componentNames[name],
            errorName: error?.name,
        });
    });
    retryUntilConnected(name);
    return getConnectionStatus(name);
};
export const closeDB = async () => {
    shuttingDown = true;
    AppLogger.info("Initiating clean disconnection sequence for all MongoDB connections.", {
        component: "MongoDB",
    });
    const connections = Object.values(records)
        .map((record) => record.connection)
        .filter((connection) => connection && (connection.readyState !== 0 || connection.getClient()));
    await Promise.all(connections.map((connection) => connection.close()));
    AppLogger.info("All MongoDB connections closed cleanly.", { component: "MongoDB" });
};
```

## File: src/config/env.js
```javascript
import "dotenv/config";
import { cleanEnv, str, port, url, email, makeValidator } from "envalid";
// ==========================================
// 1. CORE STRICT STRUCTURAL VALIDATORS
// ==========================================
const hex64 = makeValidator((value) => {
    const hexRegex = new RegExp("^[a-f0-9]{64}$", "i");
    if (!hexRegex.test(value)) {
        throw new Error("Must be a valid 64-character hexadecimal security hash string.");
    }
    return value;
});
const originArray = makeValidator((value) => {
    if (!value || typeof value !== "string") {
        throw new Error("ALLOWED_ORIGINS must be a defined comma-separated string.");
    }
    const origins = value.split(",").map(origin => origin.trim());
    const urlRegex = new RegExp("^https?:\\/\\/[^\\s\\/.?#].[^\\s]*$", "i");
    for (const origin of origins) {
        if (!urlRegex.test(origin)) {
            throw new Error(`Invalid CORS origin URL structure found: "${origin}"`);
        }
    }
    return origins;
});
const gmailAppPassword = makeValidator((value) => {
    const appPassRegex = new RegExp("^[a-z]{4}\\s[a-z]{4}\\s[a-z]{4}\\s[a-z]{4}$");
    if (!appPassRegex.test(value)) {
        throw new Error("Must be a 16-character structured Google App Password (e.g., 'xxxx xxxx xxxx xxxx').");
    }
    return value;
});
const positiveInteger = makeValidator((value) => {
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
        throw new Error("Must be a positive integer.");
    }
    return parsed;
});
const nonNegativeInteger = makeValidator((value) => {
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || parsed < 0) {
        throw new Error("Must be a non-negative integer.");
    }
    return parsed;
});
// NEW: Optional URL validator to allow empty strings for fallback/optional DBs
// This prevents envalid from crashing on startup if a secondary DB URI is missing,
// while still validating the string as a URL if it is provided.
const optionalUrl = makeValidator((value) => {
    if (!value || value === '') return '';
    try {
        new URL(value);
        return value;
    } catch {
        throw new Error(`Must be a valid URL or empty: ${value}`);
    }
});
// ==========================================
// 2. CENTRALIZED UPFRONT VALIDATION
// ==========================================
const validatedEnv = cleanEnv(process.env, {
    NODE_ENV: str({ choices: ["development", "production", "test"], default: "development" }),
    PROCESS_TYPE: str({ choices: ["api_server", "job_worker", "system_worker", "queue_sync"], default: "api_server" }),
    PORT: port({ default: 3000 }),
    WORKER_CONCURRENCY: positiveInteger({ default: 5 }),
    WORKER_LOCK_DURATION_MS: positiveInteger({ default: 30000 }),
    WORKER_LIMIT_MAX: nonNegativeInteger({ default: 50 }),
    WORKER_LIMIT_DURATION_MS: positiveInteger({ default: 10000 }),
    SERVICE_NAME: str({ default: "Khelba" }),
    ACCESS_TOKEN_SECRET: hex64(),
    REFRESH_TOKEN_SECRET: hex64(),
    ACCESS_TOKEN_EXPIRY: positiveInteger({ default: 900 }),
    REFRESH_TOKEN_EXPIRY: positiveInteger({ default: 604800 }),
    SYSTEM_INTERNAL_SECRET: hex64(),
    MAX_ALLOWED_SESSIONS: positiveInteger({ default: 1 }),
    ALLOWED_ORIGINS: originArray(),
    MOBILE_APP_REDIRECTS: str({ default: "khelba://auth/google" }),
    FRONTEND_URL: url(),
    GOOGLE_CLIENT_ID: str(),
    GOOGLE_CLIENT_SECRET: str(),
    GOOGLE_CALLBACK_URL: url(),
    // TRIPLE MONGODB CONFIGURATION
    MONGODB_MAIN_URI: optionalUrl({ default: '' }),
    MONGODB_URI: optionalUrl({ default: '' }), // Legacy fallback for backward compatibility
    MONGODB_MCQ_URI: optionalUrl({ default: '' }), // Optional: App will boot even if missing
    MONGODB_CQ_URI: optionalUrl({ default: '' }),  // Optional: App will boot even if missing
    REDIS_URL: url(),
    CLOUDINARY_CLOUD_NAME: str(),
    CLOUDINARY_API_KEY: str(),
    CLOUDINARY_API_SECRET: str(),
    EMAIL_USER: email(),
    EMAIL_PASS: gmailAppPassword(),
    EMAIL_FROM: str(),
    LOG_LEVEL: str({ choices: ["fatal", "error", "warn", "info", "debug", "trace"], default: "info" }),
    RESEND_API_KEY: str({ default: "" }),
});
// Resolve Main DB URI with fallback to legacy MONGODB_URI
const mainMongoUri = validatedEnv.MONGODB_MAIN_URI || validatedEnv.MONGODB_URI;
// ==========================================
// 3. STRUCTURED READ-ONLY DOMAIN CONFIGS
// ==========================================
export const serverConfig = Object.freeze({
    env: validatedEnv.NODE_ENV,
    processType: validatedEnv.PROCESS_TYPE,
    port: validatedEnv.PORT,
    serviceName: validatedEnv.SERVICE_NAME,
    logLevel: validatedEnv.LOG_LEVEL,
    frontendUrl: validatedEnv.FRONTEND_URL,
    allowedOrigins: validatedEnv.ALLOWED_ORIGINS,
    mobileAppRedirects: validatedEnv.MOBILE_APP_REDIRECTS.split(",").map((origin) => origin.trim()).filter(Boolean),
    worker: {
        concurrency: validatedEnv.WORKER_CONCURRENCY,
        lockDurationMS: validatedEnv.WORKER_LOCK_DURATION_MS,
        limitMax: validatedEnv.WORKER_LIMIT_MAX,
        limitDurationMS: validatedEnv.WORKER_LIMIT_DURATION_MS,
    },
});
export const securityConfig = Object.freeze({
    tokens: {
        accessTokenSecret: Buffer.from(validatedEnv.ACCESS_TOKEN_SECRET, "hex"),
        refreshTokenSecret: Buffer.from(validatedEnv.REFRESH_TOKEN_SECRET, "hex"),
        accessTokenExpiry: validatedEnv.ACCESS_TOKEN_EXPIRY,
        refreshTokenExpiry: validatedEnv.REFRESH_TOKEN_EXPIRY,
    },
    systemSecret: validatedEnv.SYSTEM_INTERNAL_SECRET,
    maxSessions: validatedEnv.MAX_ALLOWED_SESSIONS,
});
export const oauthConfig = Object.freeze({
    google: {
        clientId: validatedEnv.GOOGLE_CLIENT_ID,
        clientSecret: validatedEnv.GOOGLE_CLIENT_SECRET,
        callbackUrl: validatedEnv.GOOGLE_CALLBACK_URL
    }
});
export const dbConfig = Object.freeze({
    mongo: {
        // New explicit properties for Triple DB architecture
        mainUri: mainMongoUri,
        mcqUri: validatedEnv.MONGODB_MCQ_URI,
        cqUri: validatedEnv.MONGODB_CQ_URI,
        // Legacy property retained for backward compatibility (e.g., migrate-chat-indexes.js)
        uri: mainMongoUri,
    },
    redis: {
        url: validatedEnv.REDIS_URL
    }
});
export const storageConfig = Object.freeze({
    cloudinary: {
        cloudName: validatedEnv.CLOUDINARY_CLOUD_NAME,
        apiKey: validatedEnv.CLOUDINARY_API_KEY,
        apiSecret: validatedEnv.CLOUDINARY_API_SECRET
    }
});
export const mailConfig = Object.freeze({
    smtp: {
        user: validatedEnv.EMAIL_USER,
        pass: validatedEnv.EMAIL_PASS
    },
    from: validatedEnv.EMAIL_FROM
});
```

## File: src/models/battleHistory.model.js
```javascript
import mongoose from "mongoose";
import { serverConfig } from "../config/env.js";
const battleHistorySchema = new mongoose.Schema(
    {
        battleId: { type: String, required: true, unique: true },
        subject_code: { type: String, required: true },
        chapter: { type: Number, required: true },
        questions: { type: [mongoose.Schema.Types.Mixed], required: true },
        players: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
        scores: { type: Map, of: Number, required: true },
        players_answers: { type: mongoose.Schema.Types.Mixed, required: true },
        winner: { type: String, required: true },
        players_answers_durations: { type: mongoose.Schema.Types.Mixed, required: true },
        player_results: { type: mongoose.Schema.Types.Mixed, required: true },
        botuserid: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        isBot: { type: Boolean, default: false },
        isForfeit: { type: Boolean, default: false },
        forfeitedUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        finalizedAt: { type: Date, required: true }
    },
    {
        timestamps: true,
        autoIndex: serverConfig.env !== "production"
    }
);
// NEW: Compound index for Butcher Badge (evaluateButcherBadge)
battleHistorySchema.index({ createdAt: 1, winner: 1 });
// NEW: Compound index for DeadEye Badge (evaluateDeadEyeBadge)
battleHistorySchema.index({ players: 1, createdAt: -1 });
battleHistorySchema.index({ subject_code: 1, chapter: 1, createdAt: -1 });
export const BattleHistory = mongoose.model("BattleHistory", battleHistorySchema);
```

## File: src/models/battleReport.model.js
```javascript
import mongoose from "mongoose";
import { serverConfig } from "../config/env.js";
const battleReportSchema = new mongoose.Schema(
    {
        user_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },
        battle_count: {
            total: { type: Number, default: 0 },
            draw: { type: Number, default: 0 },
            losses: { type: Number, default: 0 },
            win: { type: Number, default: 0 }
        },
        battle_points: { type: Number, default: 0 },
        performance: {
            answered_questions: { type: Number, default: 0 },
            correct_answers: { type: Number, default: 0 },
            wrong_answers: { type: Number, default: 0 },
            timed_out_answers: { type: Number, default: 0 },
            total_answer_time: { type: Number, default: 0 },
            accuracy: { type: Number, default: 0 }
        },
        streak: {
            currentStreak: { type: Number, default: 0 },
            longest_streak: { type: Number, default: 0 },
            lastMatchDate: { type: String, default: null },
            timezone: { type: String, default: "Asia/Dhaka" }
        }
    },
    {
        timestamps: true,
        autoIndex: serverConfig.env !== "production"
    }
);
battleReportSchema.index({ battle_points: -1, user_id: 1 });
battleReportSchema.index({ "streak.currentStreak": -1 });
battleReportSchema.index({ "battle_count.win": -1 });
export const BattleReport = mongoose.model("BattleReport", battleReportSchema);
```

## File: src/models/mcq.model.js
```javascript
import mongoose from "mongoose";
// UPDATED: Import the specific MCQ connection
import { mcqConnection } from "../config/db.js";
// Graceful fallback: If MCQ DB is not configured, use the Main DB connection 
// to prevent startup crashes.
const connection = mcqConnection || mongoose;
const questionSchema = new mongoose.Schema(
    {
        board: { type: String, default: null, uppercase: true },
        college: { type: String, default: null, uppercase: true },
        year: { type: Number, default: null },
        question_number: { type: String, required: true },
        context: { type: String, default: null },
        question: { type: String, required: true },
        options: {
            type: [String],
            required: true,
            validate: {
                validator: (v) => Array.isArray(v) && v.length > 0,
                message: "Options must contain at least one string option."
            }
        },
        sub_statements: { type: [String], default: undefined },
        sub_question: { type: String, default: null },
        has_image: { type: Boolean, default: false },
        image: {
            url: { type: String, default: null },
            public_id: { type: String, default: null }
        },
        subject_code: { type: String, required: true },
        chapter: { type: Number, required: true },
        answer: { type: String, required: true }, // Expecting: "ক", "খ", "গ", or "ঘ"
        // --- Verification tracking ---
        verification: {
            status: {
                type: String,
                enum: ["unverified", "verified", "flagged", "rejected"],
                default: "unverified"
            },
            verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
            verifiedAt: { type: Date, default: null },
            note: { type: String, default: null }
        },
        explanation:{
            type: String,
            default:null
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    }
);
// ==========================================
//           PERFORMANCE INDEXES             
// ==========================================
// Primary query read path for battle logic loops
questionSchema.index({ subject_code: 1, chapter: 1 });
// CRITICAL: Bind strictly to the MCQ DB connection
export const Mcq = connection.model("Mcq", questionSchema);
```

## File: src/models/user.model.js
```javascript
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import {
    VALID_USER_ROLES,
    GET_USER_STATUS,
    VALID_USER_STATUSES,
    GET_USER_PROVIDER,
    VALID_USER_PROVIDERS,
    GET_USER_TIERS,
    VALID_USER_TIERS,
    GET_USER_ROLES
} from "../constants/user.constants.js";
import { securityConfig, serverConfig } from "../config/env.js";
import { EncryptJWT } from "jose"; // High performance token encryption factory
const ACCESS_TOKEN_EXPIRY = securityConfig.tokens.accessTokenExpiry;
const REFRESH_TOKEN_EXPIRY = securityConfig.tokens.refreshTokenExpiry;
const ACCESS_TOKEN_SECRET = securityConfig.tokens.accessTokenSecret;
const REFRESH_TOKEN_SECRET = securityConfig.tokens.refreshTokenSecret;
const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            unique: true,
            required: [true, "Username is required"],
            trim: true,
            lowercase: true,
            minlength: [3, "Username must be at least 3 characters"],
        },
        usernameChangedAt: {
            type: Date,
            default: null
        },
        email: {
            type: String,
            unique: true,
            required: [true, "Email is required"],
            lowercase: true,
            trim: true
            // Redundant Mongoose regex matching stripped! Handled cleanly upfront by Zod.
        },
        password: {
            type: String,
            minlength: [4, "Password must be at least 4 characters"],
            select: false
        },
        provider: {
            type: String,
            enum: VALID_USER_PROVIDERS,
            default: GET_USER_PROVIDER.LOCAL,
            required: true
        },
        oauthId: {
            type: String,
            unique: true,
            sparse: true
        },
        role: {
            type: String,
            enum: {
                values: VALID_USER_ROLES,
                message: "{VALUE} is not a supported role"
            },
            default: GET_USER_ROLES.MEMBER
        },
        tier: {
            type: String,
            required: true,
            enum: {
                values: VALID_USER_TIERS,
                message: "{VALUE} is not a supported role"
            },
            default: GET_USER_TIERS.FREE
        },
        avatar: {
            publicId: { type: String, required: false },
            url: { type: String, required: false },
            mimeType: { type: String, required: false }
        },
        passwordResetToken: { type: String, select: false },
        passwordResetExpires: { type: Date, select: false },
        tokenVersion: { type: Number, default: 1, required: true },
        isEmailVerified: { type: Boolean, default: false, required: true },
        status: {
            type: String,
            enum: {
                values: VALID_USER_STATUSES,
                message: "{VALUE} is not a supported account state status"
            },
            default: GET_USER_STATUS.ACTIVE
        },
        profile: {
            institution: { type: String, trim: true, maxlength: 160, default: null },
            bio: { type: String, trim: true, maxlength: 500, default: null },
            gender: { type: String, trim: true, maxlength: 32, default: null },
            education_level: { type: String, enum: ["SSC", "HSC", "SCHOOL"], default: "HSC" },
            education_year: { type: Number, min: 1, max: 8, default: 1 },
            education_stream: { type: String, enum: ["SCIENCE", "ARTS", "COMMERCE"], default: "SCIENCE" }
        },
        friends: [{
            user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
            status: { type: String, enum: ["requested", "accepted", "rejected"], required: true },
            requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
            updatedAt: { type: Date, default: Date.now }
        }],
    },
    {
        timestamps: true,
        autoIndex: serverConfig.env !== "production"
    }
);
userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ status: 1, createdAt: -1 });
// Optional but recommended for ultimate prefix search performance
userSchema.index({ username: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
userSchema.index({ email: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;
    try {
        this.password = await bcrypt.hash(this.password, 12);
    } catch (err) {
        throw err;
    }
});
userSchema.methods.isPasswordCorrect = async function (password) {
    if (!this.password) return false;
    return bcrypt.compare(password, this.password);
};
userSchema.methods.generateAccessToken = async function (sessionId) {
    return new EncryptJWT({
        userId: this._id.toString(),
        sessionId: sessionId.toString(),
        role: this.role,
        tokenVersion: this.tokenVersion,
        tier: this.tier,
        profile: {
            education_level: this.profile?.education_level || "HSC",
            education_year: this.profile?.education_year || 1,
            education_stream: this.profile?.education_stream || "SCIENCE"
        }
    })
        .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
        .setExpirationTime(`${ACCESS_TOKEN_EXPIRY}s`)
        .encrypt(ACCESS_TOKEN_SECRET);
};
userSchema.methods.generateRefreshToken = async function (sessionIdText) {
    return new EncryptJWT({
        userId: this._id.toString(),
        sessionId: sessionIdText.toString(),
        tokenVersion: this.tokenVersion
    })
        .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
        .setExpirationTime(`${REFRESH_TOKEN_EXPIRY}s`)
        .encrypt(REFRESH_TOKEN_SECRET);
};
export const User = mongoose.model("User", userSchema);
```

## File: src/modules/auth/auth.controller.js
```javascript
import { AuthService } from "./auth.service.js";
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import { cookieOptions, clearCookieOptions } from "../../utils/cookieOptions.js";
import { isValidRefreshToken } from "../../utils/isValidRefreshToken.js"
import { Session } from "../../models/session.model.js";
import { serverConfig } from "../../config/env.js";
import { GET_JOB_NAME } from "../../constants/jobs.constants.js";
import { mainQueue } from "../../queues/main.queue.js";
import { encryptQueuePayload } from "../../utils/queuePayload.js";
import { isMobilePlatform } from "../../utils/mobileGoogleAuth.js";
const clearAuthCookies = (res) => {
    res.clearCookie("refreshToken", clearCookieOptions);
    res.clearCookie("accessToken", clearCookieOptions);
};
export const AuthController = {
    register: asyncHandler(async (req, res) => {
        const { username, email, password, education_level, education_year, education_stream } = req.body;
        const userAgent = req.headers["user-agent"] || "unknown";
        const ipAddress = req.ip || req.socket.remoteAddress || "unknown";
        const { userProfile } = await AuthService.register({
            username,
            email,
            password,
            education_level,
            education_year,
            education_stream,
            userAgent,
            ipAddress,
            uploadContext: req.avatar
        });
        return res
            .status(201)
            .json(
                new ApiResponse(
                    201,
                    userProfile,
                    "Registration successful. Please verify your email. Verification code has been sent."
                )
            );
    }),
    // Update googleLoginCallback
    googleLoginCallback: asyncHandler(async (req, res) => {
        const user = req.user;
        if (!user) {
            return res.redirect(`${serverConfig.frontendUrl}/login?error=Unauthorized`);
        }
        const sessionDetails = {
            userAgent: req.headers["user-agent"] || "unknown",
            ipAddress: req.ip || req.socket.remoteAddress || "unknown"
        };
        const result = await AuthService.handleGoogleSession(user, sessionDetails);
        // NEW: Redirect to set password page if mandatory
        if (result.requiresPasswordSetup) {
            return res.redirect(`${serverConfig.frontendUrl}/set-password#token=${encodeURIComponent(result.setupToken)}&email=${encodeURIComponent(result.email)}`); // NOTE : This user may need to be updated
        }
        res.clearCookie("accessToken", clearCookieOptions);
        res.cookie("refreshToken", result.rawRefreshToken, cookieOptions);
        res.redirect(`${serverConfig.frontendUrl}/auth/google/callback#token=${encodeURIComponent(result.accessToken)}`);
    }),
    // ADD THIS NEW CONTROLLER METHOD
    // In src/modules/auth/auth.controller.js
    setPassword: asyncHandler(async (req, res) => {
        const { token, password, education_level, education_year, education_stream } = req.body;
        const userAgent = req.headers["user-agent"] || "unknown";
        const ipAddress = req.ip || req.socket.remoteAddress || "unknown";
        // 1. Set the password and generate new tokens
        const data = await AuthService.setPassword(token, password, userAgent, ipAddress, {
            education_level,
            education_year,
            education_stream
        });
        // 2. Set ONLY the refresh token in the HTTP-only cookie
        res.cookie("refreshToken", data.rawRefreshToken, cookieOptions);
        const responseData = {
            accessToken: data.accessToken,
            userProfile: data.userProfile
        };
        // 3. If mobile, also send RT in the JSON body
        if (isMobilePlatform(req)) {
            responseData.refreshToken = data.rawRefreshToken;
        }
        return res.status(200).json(
            new ApiResponse(200, responseData, "Password set successfully. You are now logged in.")
        );
    }),
    login: asyncHandler(async (req, res) => {
        const existingCookieToken = req.cookies?.refreshToken;
        clearAuthCookies(res);
        const { email, password } = req.body;
        const userAgent = req.headers["user-agent"] || "unknown";
        const ipAddress = req.ip || req.socket.remoteAddress || "unknown";
        const data = await AuthService.login({ email, password, userAgent, ipAddress });
        if (existingCookieToken) {
            try {
                const decoded = await isValidRefreshToken(existingCookieToken);
                if (decoded?.sessionId) {
                    await Session.updateOne(
                        { _id: decoded.sessionId, user: decoded.userId },
                        { $set: { isValid: false } }
                    );
                }
            } catch (error) {
                if (!(error instanceof ApiError) || error.statusCode >= 500) throw error;
            }
        }
        res.cookie("refreshToken", data.rawRefreshToken, cookieOptions);
        const responseData = {
            accessToken: data.accessToken,
            userProfile: data.userProfile
        };
        if (isMobilePlatform(req)) {
            responseData.refreshToken = data.rawRefreshToken;
        }
        return res
            .status(200)
            .json(new ApiResponse(200, responseData, "User logged in successfully."));
    }),
    refreshSession: asyncHandler(async (req, res) => {
        res.clearCookie("accessToken", clearCookieOptions);
        const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
        if (!incomingRefreshToken) {
            clearAuthCookies(res);
            throw new ApiError(401, "Session renewal failed. Refresh token cookie missing.").asWarn();
        }
        let tokens;
        try {
            tokens = await AuthService.rotateTokens(incomingRefreshToken);
        } catch (error) {
            if (error instanceof ApiError && error.statusCode === 401) {
                clearAuthCookies(res);
            }
            throw error;
        }
        const { newAccessToken, newRawRefreshToken, userProfile } = tokens;
        res.clearCookie("accessToken", clearCookieOptions);
        res.cookie("refreshToken", newRawRefreshToken, cookieOptions);
        const responseData = {
            user: userProfile,
            accessToken: newAccessToken
        };
        if (isMobilePlatform(req)) {
            responseData.refreshToken = newRawRefreshToken;
        }
        return res.json(
            new ApiResponse(
                200,
                responseData,
                "Session tokens rotated successfully!"
            )
        );
    }),
    logout: asyncHandler(async (req, res) => {
        const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
        const authHeader = req.headers.authorization;
        const bearerMatch = typeof authHeader === "string" && /^Bearer\s+(\S+)$/i.exec(authHeader);
        const currentAccessToken = bearerMatch ? bearerMatch[1] : authHeader?.trim() || req.cookies?.accessToken;
        clearAuthCookies(res);
        await AuthService.logout(incomingRefreshToken, currentAccessToken);
        return res
            .status(200)
            .json(new ApiResponse(200, null, "User logged out successfully. Access terminated instantly."));
    }),
    logoutAll: asyncHandler(async (req, res) => {
        const userId = req.user?._id;
        if (!userId) {
            throw new ApiError(401, "Authentication required.");
        }
        clearAuthCookies(res);
        await AuthService.logoutAll(userId);
        return res
            .status(200)
            .json(new ApiResponse(200, null, "Global forced logout successful. All terminal access keys revoked instantly."));
    }),
    forgotPassword: asyncHandler(async (req, res) => {
        const { email } = req.body;
        const rawResetToken = await AuthService.generatePasswordResetToken(email);
        if (rawResetToken) {
            const resetUrl = `${serverConfig.frontendUrl}/reset-password?token=${rawResetToken}`;
            await mainQueue.add(
                GET_JOB_NAME.sendPasswordResetEmail,
                { encryptedPayload: await encryptQueuePayload({ email: email.toLowerCase().trim(), resetUrl }) }
            );
        }
        return res
            .status(200)
            .json(new ApiResponse(200, null, "If an account with a password matches that email, a secure reset link has been dispatched."));
    }),
    resetPassword: asyncHandler(async (req, res) => {
        const { token } = req.params;
        const { password } = req.body;
        await AuthService.resetPassword(token, password);
        return res
            .status(200)
            .json(new ApiResponse(200, null, "Password updated successfully. All multi-device tokens invalidated."));
    }),
    changePassword: asyncHandler(async (req, res) => {
        const userId = req.user?._id;
        const { currentPassword, newPassword } = req.body;
        await AuthService.changePassword(userId, currentPassword, newPassword);
        return res
            .status(200)
            .json(new ApiResponse(200, null, "Password modified successfully. Other terminal sessions terminated."));
    }),
    verifyEmail: asyncHandler(async (req, res) => {
        const { token } = req.params;
        const userAgent = req.headers["user-agent"] || "unknown";
        const ipAddress = req.ip || req.socket.remoteAddress || "unknown";
        const data = await AuthService.verifyEmail(token, userAgent, ipAddress);
        res.cookie("refreshToken", data.rawRefreshToken, cookieOptions);
        return res
            .status(200)
            .json(new ApiResponse(200, {
                accessToken: data.accessToken,
                userProfile: data.userProfile
            }, "User logged in successfully."));
    }),
    sendEmailVerificationToken: asyncHandler(async (req, res) => {
        const { email } = req.body;
        await AuthService.sendEmailVerificationToken(email);
        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    null,
                    "Email dispatched to your email address."
                )
            );
    }),
};
```

## File: src/modules/auth/auth.routes.js
```javascript
import { Router } from "express";
import { AuthController } from "./auth.controller.js";
import { AuthValidator } from "./auth.validator.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { handleImageUpload } from "../../middlewares/upload.middleware.js";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import passport from "passport";
import { AuthMobileController } from "./auth.mobile.controller.js";
import {
    buildAppRedirect,
    isAllowedMobileRedirect,
    issueMobileGoogleCode,
    signMobileState,
    verifyMobileState
} from "../../utils/mobileGoogleAuth.js";
import { serverConfig } from "../../config/env.js";
export const authRouter = Router();
authRouter.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});
authRouter.route("/register").post(handleImageUpload, validate(AuthValidator.registerSchema), AuthController.register);
authRouter.route("/login").post(validate(AuthValidator.loginSchema), AuthController.login);
authRouter.route("/refresh").post(AuthController.refreshSession);
authRouter.route("/logout").post(AuthController.logout);
authRouter.route("/logout-all").post(authenticateUser, AuthController.logoutAll);
authRouter.route("/forgot-password").post(validate(AuthValidator.forgotPasswordSchema), AuthController.forgotPassword);
authRouter.route("/reset-password/:token").post(validate(AuthValidator.resetPasswordSchema), AuthController.resetPassword);
authRouter.route("/change-password").post(authenticateUser, validate(AuthValidator.changePasswordSchema), AuthController.changePassword);
authRouter.route("/verify-email/:token").post(validate(AuthValidator.verifyEmailSchema), AuthController.verifyEmail);
authRouter.route("/send-verification-email").post(validate(AuthValidator.emailSchema), AuthController.sendEmailVerificationToken);
authRouter.get("/google", (req, res, next) => {
    if (req.query.client === "mobile") {
        const redirect = String(req.query.redirect || "");
        const state = String(req.query.state || "");
        if (!isAllowedMobileRedirect(redirect) || !/^[A-Za-z0-9_-]{16,128}$/.test(state)) {
            return res.status(400).send("Invalid mobile redirect");
        }
        const signedState = signMobileState({ redirect, state });
        return passport.authenticate("google", {
            scope: ["profile", "email"],
            session: false,
            state: signedState
        })(req, res, next);
    }
    return passport.authenticate("google", { scope: ["profile", "email"], session: false })(req, res, next);
});
authRouter.get("/google/callback", (req, res, next) => {
    const mobile = verifyMobileState(String(req.query.state || ""));
    if (mobile) {
        return passport.authenticate("google", { session: false }, async (error, user) => {
            if (error || !user) {
                return res.redirect(buildAppRedirect(mobile.redirect, {
                    error: "access_denied",
                    state: mobile.state
                }));
            }
            try {
                const code = await issueMobileGoogleCode({
                    userId: user._id,
                    redirect: mobile.redirect
                });
                return res.redirect(buildAppRedirect(mobile.redirect, {
                    code,
                    state: mobile.state
                }));
            } catch (callbackError) {
                return next(callbackError);
            }
        })(req, res, next);
    }
    return passport.authenticate("google", { failureRedirect: "/login", session: false }, (error, user) => {
        if (error || !user) {
            return res.redirect(`${serverConfig.frontendUrl}/login?error=Unauthorized`);
        }
        req.user = user;
        return AuthController.googleLoginCallback(req, res, next);
    })(req, res, next);
});
authRouter.post("/google/exchange", AuthMobileController.googleExchange);
authRouter.route("/set-password").post(validate(AuthValidator.setPasswordSchema), AuthController.setPassword);
```

## File: src/modules/auth/auth.service.js
```javascript
// src/modules/auth/auth.service.js
import mongoose from "mongoose";
import { User } from "../../models/user.model.js";
import { Session } from "../../models/session.model.js";
import { ApiError } from "../../utils/ApiError.js";
import crypto from "crypto";
import { CACHE_KEYS, CACHE_TTL } from "../../constants/cache.constants.js";
import { isValidRefreshToken } from "../../utils/isValidRefreshToken.js";
import { runInTransaction } from "../../utils/transaction.js";
import { AppLogger } from "../../utils/logger.js";
import { serverConfig, securityConfig } from "../../config/env.js";
import { CacheService } from "../../services/cache.service.js";
import { GET_USER_PROVIDER } from "../../constants/user.constants.js";
import { GET_JOB_NAME } from "../../constants/jobs.constants.js";
import { mainQueue } from "../../queues/main.queue.js";
import { jwtDecrypt } from "jose";
import { encryptQueuePayload } from "../../utils/queuePayload.js";
import { EncryptJWT, SignJWT, jwtVerify } from "jose";
import { hasPasswordCredential } from "./passwordReset.utils.js";
const MAX_ALLOWED_SESSIONS = securityConfig.maxSessions;
const enforceSessionCap = async (userId, dbSession = null) => {
    const query = Session.find({
        user: userId,
        expiresAt: { $gt: new Date() },
        isValid: true
    }).sort({ createdAt: 1 });
    if (dbSession) query.session(dbSession);
    const activeSessions = await query;
    if (activeSessions.length >= MAX_ALLOWED_SESSIONS) {
        const sessionsToRevoke = activeSessions.slice(0, activeSessions.length - MAX_ALLOWED_SESSIONS + 1);
        const updateQuery = Session.updateMany(
            { _id: { $in: sessionsToRevoke.map(({ _id }) => _id) } },
            { $set: { isValid: false } }
        );
        if (dbSession) await updateQuery.session(dbSession);
        else await updateQuery;
    }
};
const hashRefreshToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const educationProfile = (user) => ({
    education_level: user.profile?.education_level || "HSC",
    education_year: user.profile?.education_year || 1,
    education_stream: user.profile?.education_stream || "SCIENCE"
});
const authUserProfile = (user) => ({
    _id: user._id,
    id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
    tier: user.tier,
    avatar: user.avatar,
    profile: educationProfile(user)
});
export const AuthService = {
    async register({ username, email, password, education_level, education_year, education_stream, uploadContext }) {
        const normalizedEmail = email.toLowerCase().trim();
        const normalizedUsername = username.toLowerCase().trim();
        const existingUser = await User.findOne({
            $or: [
                { email: normalizedEmail },
                { username: normalizedUsername }
            ]
        }).select("_id");
        if (existingUser) {
            throw new ApiError(400, "An account with this username or email already exists.");
        }
        const newUser = await User.create({
            username: normalizedUsername,
            email: normalizedEmail,
            password,
            profile: { education_level, education_year, education_stream },
            provider: GET_USER_PROVIDER.LOCAL,
            isEmailVerified: false,
            avatar: {
                publicId: uploadContext.publicId,
                url: uploadContext.url,
                mimeType: uploadContext.mimeType
            }
        });
        const rawVerificationToken = crypto.randomBytes(32).toString("hex");
        const hashedToken = crypto.createHash("sha256").update(rawVerificationToken).digest("hex");
        await CacheService.set(CACHE_KEYS.EMAIL_VERIFICATION_TOKEN(hashedToken), newUser._id.toString(), CACHE_TTL.EMAIL_VERIFICATION_TOKEN);
        const verificationUrl = `${serverConfig.frontendUrl}/verify-email?token=${rawVerificationToken}`;
        await mainQueue.add(GET_JOB_NAME.sendVerificationEmail, { encryptedPayload: await encryptQueuePayload({ email: normalizedEmail, verificationUrl }) });
        return {
            userProfile: {
                id: newUser._id,
                username: newUser.username,
                email: newUser.email,
                avatar: newUser.avatar.url,
                isEmailVerified: false,
                profile: educationProfile(newUser)
            }
        };
    },
    async login({ email, password, userAgent, ipAddress }) {
        const normalizedEmail = email.toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail }).select("+password");
        if (!user) throw new ApiError(401, "Invalid email or password credentials provided.");
        if (user.status !== "ACTIVE") throw new ApiError(403, "This account is not active.");
        if (!user.isEmailVerified) throw new ApiError(403, "Your email address is not verified. Please verify your email first.");
        if (!user.password) throw new ApiError(400, "This account does not have a password set. Please use Google login or set a password first.");
        const isPasswordMatch = await user.isPasswordCorrect(password);
        if (!isPasswordMatch) throw new ApiError(401, "Invalid email or password credentials provided.");
        let loginResult;
        await runInTransaction(async (dbSession) => {
            await enforceSessionCap(user._id, dbSession);
            const sessionObjectId = new mongoose.Types.ObjectId();
            const sessionIdString = sessionObjectId.toString();
            const accessToken = await user.generateAccessToken(sessionIdString);
            const rawRefreshToken = await user.generateRefreshToken(sessionIdString);
            const expiryMs = securityConfig.tokens.refreshTokenExpiry * 1000;
            const expiresAt = new Date(Date.now() + expiryMs);
            await Session.create([{
                _id: sessionObjectId,
                user: user._id,
                hashedRefreshToken: rawRefreshToken,
                userAgent: userAgent || "unknown",
                ipAddress: ipAddress || "unknown",
                expiresAt: expiresAt
            }], { session: dbSession });
            loginResult = { accessToken, rawRefreshToken, userProfile: authUserProfile(user) };
        });
        return loginResult;
    },
    async handleGoogleSession(user, { userAgent, ipAddress }) {
        const fullUser = await User.findById(user._id).select("+password");
        if (!fullUser) throw new ApiError(404, "User not found.");
        if (fullUser.status !== "ACTIVE") throw new ApiError(403, "This account is not active.");
        if (!fullUser.password) {
            const setupToken = await new SignJWT({ email: fullUser.email.toLowerCase().trim() })
                .setProtectedHeader({ alg: "HS256" })
                .setExpirationTime("15m")
                .sign(securityConfig.tokens.accessTokenSecret);
            return { requiresPasswordSetup: true, setupToken, email: fullUser.email };
        }
        let sessionResult;
        await runInTransaction(async (dbSession) => {
            await enforceSessionCap(fullUser._id, dbSession);
            const sessionObjectId = new mongoose.Types.ObjectId();
            const sessionIdString = sessionObjectId.toString();
            const accessToken = await fullUser.generateAccessToken(sessionIdString);
            const rawRefreshToken = await fullUser.generateRefreshToken(sessionIdString);
            const expiryMs = securityConfig.tokens.refreshTokenExpiry * 1000;
            const expiresAt = new Date(Date.now() + expiryMs);
            await Session.create([{
                _id: sessionObjectId,
                user: fullUser._id,
                hashedRefreshToken: rawRefreshToken,
                userAgent: userAgent || "unknown",
                ipAddress: ipAddress || "unknown",
                expiresAt: expiresAt
            }], { session: dbSession });
            sessionResult = { accessToken, rawRefreshToken, userProfile: authUserProfile(fullUser) };
        });
        return sessionResult;
    },
    async setPassword(token, newPassword, userAgent, ipAddress, education) {
        if (!token || typeof token !== 'string') throw new ApiError(400, "Invalid setup token.").asWarn();
        let payload;
        try {
            const { payload: verifiedPayload } = await jwtVerify(token, securityConfig.tokens.accessTokenSecret);
            payload = verifiedPayload;
        } catch (error) {
            throw new ApiError(400, "Setup token is invalid or has expired.").asWarn();
        }
        if (!payload.email || typeof payload.email !== 'string') throw new ApiError(400, "Invalid setup token payload.").asWarn();
        const normalizedEmail = payload.email.toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail }).select("+password");
        if (!user) throw new ApiError(404, "User account no longer exists.").asError();
        if (user.password) throw new ApiError(400, "Password is already set for this account. Please use the change password feature.").asWarn();
        user.profile = user.profile || {};
        user.profile.education_level = education.education_level;
        user.profile.education_year = education.education_year;
        user.profile.education_stream = education.education_stream;
        user.password = newPassword;
        await user.save();
        let sessionResult;
        await runInTransaction(async (dbSession) => {
            await enforceSessionCap(user._id, dbSession);
            const sessionObjectId = new mongoose.Types.ObjectId();
            const sessionIdString = sessionObjectId.toString();
            const accessToken = await user.generateAccessToken(sessionIdString);
            const rawRefreshToken = await user.generateRefreshToken(sessionIdString);
            const expiryMs = securityConfig.tokens.refreshTokenExpiry * 1000;
            const expiresAt = new Date(Date.now() + expiryMs);
            await Session.create([{
                _id: sessionObjectId,
                user: user._id,
                hashedRefreshToken: rawRefreshToken,
                userAgent: userAgent || "password-setup",
                ipAddress: ipAddress || "unknown",
                expiresAt: expiresAt
            }], { session: dbSession });
            sessionResult = { accessToken, rawRefreshToken, userProfile: authUserProfile(user) };
        });
        return sessionResult;
    },
    async rotateTokens(rawRefreshToken) {
        const decodedToken = await isValidRefreshToken(rawRefreshToken);
        const { userId, sessionId } = decodedToken;
        const user = await User.findById(userId).select("_id username email role tier tokenVersion status avatar profile.education_level profile.education_year profile.education_stream");
        if (!user || user.status !== "ACTIVE") throw new ApiError(401, "User account is no longer active.");
        const [newAccessToken, newRawRefreshToken] = await Promise.all([
            user.generateAccessToken(sessionId),
            user.generateRefreshToken(sessionId)
        ]);
        const rotated = await Session.findOneAndUpdate(
            { _id: sessionId, user: userId, isValid: true, expiresAt: { $gt: new Date() }, hashedRefreshToken: hashRefreshToken(rawRefreshToken) },
            { $set: { hashedRefreshToken: hashRefreshToken(newRawRefreshToken) } },
            { returnDocument: 'after' }
        );
        if (!rotated) throw new ApiError(409, "Refresh token was already used. Please retry with the latest session token.").asInfo();
        return { newAccessToken, newRawRefreshToken, userProfile: authUserProfile(user) };
    },
    async logout(refreshToken, accessToken) {
        if (refreshToken) {
            try {
                const decodedRefresh = await isValidRefreshToken(refreshToken);
                // 🚀 OPTIMIZATION: Invalidate auth cache immediately on logout
                await CacheService.del(CACHE_KEYS.AUTH_USER(decodedRefresh.userId));
                await Session.updateOne({ _id: decodedRefresh.sessionId, user: decodedRefresh.userId }, { $set: { isValid: false } });
            } catch (error) {
                if (!(error instanceof ApiError) || error.statusCode >= 500) throw error;
                if (error.statusCode === 409) {
                    const { payload } = await jwtDecrypt(refreshToken, securityConfig.tokens.refreshTokenSecret);
                    await CacheService.del(CACHE_KEYS.AUTH_USER(payload.userId)); // 🚀 OPTIMIZATION
                    await Session.updateOne({ _id: payload.sessionId, user: payload.userId }, { $set: { isValid: false } });
                }
                AppLogger.warn("Ignoring invalid or expired refresh token during logout", { component: "auth-service", service: "logout" });
            }
        }
        if (accessToken) {
            let decodedAccess;
            try {
                ({ payload: decodedAccess } = await jwtDecrypt(accessToken, securityConfig.tokens.accessTokenSecret));
            } catch {
                decodedAccess = null;
            }
            if (
                typeof decodedAccess?.userId === "string" &&
                mongoose.isValidObjectId(decodedAccess.userId) &&
                typeof decodedAccess?.sessionId === "string" &&
                mongoose.isValidObjectId(decodedAccess.sessionId)
            ) {
                await CacheService.del(CACHE_KEYS.AUTH_USER(decodedAccess.userId)); // 🚀 OPTIMIZATION
                await Session.updateOne({ _id: decodedAccess.sessionId, user: decodedAccess.userId }, { $set: { isValid: false } });
            }
            const remainingSeconds = Number(decodedAccess?.exp) - Math.floor(Date.now() / 1000);
            if (remainingSeconds > 0) {
                await CacheService.set(CACHE_KEYS.BLACKLIST_TOKEN(accessToken), "true", Math.ceil(remainingSeconds));
            }
        }
    },
    async logoutAll(userId) {
        if (!userId) throw new ApiError(400, "User context identifier is required for global logout request.").asWarn();
        const userIdString = userId.toString();
        await CacheService.del(CACHE_KEYS.AUTH_USER(userIdString)); // 🚀 OPTIMIZATION
        await runInTransaction(async (dbSession) => {
            const user = await User.findById(userIdString).session(dbSession);
            if (!user) throw new ApiError(404, "User account no longer exists.");
            user.tokenVersion += 1;
            await user.save({ session: dbSession });
            await Session.updateMany({ user: userIdString }, { $set: { isValid: false } }).session(dbSession);
        });
    },
    async generatePasswordResetToken(email) {
        if (!email || typeof email !== 'string') return null;
        const normalizedEmail = email.toLocaleLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail }).select("_id +password");
        if (!hasPasswordCredential(user)) return null;
        const userIdString = user._id.toString();
        const rateLimitKey = CACHE_KEYS.PASSWORD_RESET_RATE_LIMIT(userIdString);
        const accepted = await CacheService.setIfAbsent(rateLimitKey, "1", CACHE_TTL.PASSWORD_RESET_RATE_LIMIT);
        if (!accepted) throw new ApiError(429, "Too many password reset attempts. Please wait a minute before requesting another link.").asWarn();
        const rawResetToken = crypto.randomBytes(32).toString("hex");
        const hashedToken = crypto.createHash("sha256").update(rawResetToken).digest("hex");
        await CacheService.set(CACHE_KEYS.PASSWORD_RESET_TOKEN(hashedToken), userIdString, CACHE_TTL.PASSWORD_RESET_TOKEN);
        return rawResetToken;
    },
    async resetPassword(rawToken, newPassword) {
        if (!rawToken || typeof rawToken !== 'string') throw new ApiError(400, "Invalid token format.").asWarn();
        const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
        const tokenKey = CACHE_KEYS.PASSWORD_RESET_TOKEN(hashedToken);
        const userId = await CacheService.get(tokenKey);
        if (!userId) throw new ApiError(400, "Password reset token is invalid or has expired.").asWarn();
        const OldTTL = await CacheService.getTTL(tokenKey);
        const claimedUserId = await CacheService.getDel(tokenKey);
        if (!claimedUserId || claimedUserId !== userId) throw new ApiError(400, "Password reset token is invalid or has expired.").asWarn();
        await CacheService.del(CACHE_KEYS.AUTH_USER(claimedUserId)); // 🚀 OPTIMIZATION
        try {
            await runInTransaction(async (dbSession) => {
                const user = await User.findById(userId).select("+password").session(dbSession);
                if (!user) throw new ApiError(404, "User account no longer exists.");
                user.password = newPassword;
                user.tokenVersion += 1;
                await user.save({ session: dbSession });
                await Session.updateMany({ user: userId }, { isValid: false }).session(dbSession);
            });
        } catch (error) {
            if (OldTTL !== null) await CacheService.set(tokenKey, userId, Math.max(1, OldTTL));
            if (error instanceof ApiError) throw error;
            const dbFault = new ApiError(500, "Failed to update user's credentials due to an internal server issue.");
            dbFault.cause = error;
            throw dbFault;
        }
    },
    async changePassword(userId, currentPassword, newPassword) {
        if (!userId || !currentPassword || !newPassword) throw new ApiError(400, "All fields are required.").asWarn();
        const userIdString = userId.toString();
        await CacheService.del(CACHE_KEYS.AUTH_USER(userIdString)); // 🚀 OPTIMIZATION
        const userPreCheck = await User.findById(userIdString).select("+password");
        if (!userPreCheck) throw new ApiError(404, "User account not found.");
        if (!hasPasswordCredential(userPreCheck)) throw new ApiError(400, "This account does not have a password set. Please complete password setup first.").asWarn();
        const isMatch = await userPreCheck.isPasswordCorrect(currentPassword);
        if (!isMatch) throw new ApiError(401, "The current password provided is incorrect.").asWarn();
        const isSamePassword = await userPreCheck.isPasswordCorrect(newPassword);
        if (isSamePassword) throw new ApiError(400, "New password cannot be the same as your current password.").asWarn();
        await runInTransaction(async (dbSession) => {
            const user = await User.findById(userIdString).session(dbSession);
            if (!user) throw new ApiError(404, "User account no longer exists.");
            user.password = newPassword;
            user.tokenVersion += 1;
            await user.save({ session: dbSession });
            await Session.updateMany({ user: user._id }, { isValid: false }).session(dbSession);
        });
    },
    async verifyEmail(rawToken, userAgent, ipAddress) {
        if (!rawToken || typeof rawToken !== "string") throw new ApiError(400, "Invalid or missing verification token.").asWarn();
        const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
        const tokenKey = CACHE_KEYS.EMAIL_VERIFICATION_TOKEN(hashedToken);
        const userId = await CacheService.getDel(tokenKey);
        if (!userId) throw new ApiError(400, "Verification token is invalid or has expired.").asWarn();
        const user = await User.findById(userId);
        if (!user) throw new ApiError(404, "User account no longer exists.").asError();
        if (user.isEmailVerified) throw new ApiError(400, "This email address has already been verified.").asWarn();
        user.isEmailVerified = true;
        await user.save();
        let verifyResult;
        await runInTransaction(async (dbSession) => {
            await enforceSessionCap(user._id, dbSession);
            const preGeneratedSessionId = new mongoose.Types.ObjectId();
            const accessToken = await user.generateAccessToken(preGeneratedSessionId);
            const rawRefreshToken = await user.generateRefreshToken(preGeneratedSessionId);
            const expiryMs = securityConfig.tokens.refreshTokenExpiry * 1000;
            const expiresAt = new Date(Date.now() + expiryMs);
            await Session.create([{
                _id: preGeneratedSessionId,
                user: user._id,
                hashedRefreshToken: rawRefreshToken,
                userAgent: userAgent || "unknown",
                ipAddress: ipAddress || "unknown",
                expiresAt: expiresAt
            }], { session: dbSession });
            verifyResult = { accessToken, rawRefreshToken, userProfile: authUserProfile(user) };
        });
        return verifyResult;
    },
    async sendEmailVerificationToken(email) {
        if (!email || typeof email !== 'string') throw new ApiError(400, "Invalid email address.").asWarn();
        const normalizedEmail = email.toLocaleLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail }).select("_id provider isEmailVerified");
        if (!user) throw new ApiError(404, "User account with email no longer exist.");
        if (user.provider !== GET_USER_PROVIDER.LOCAL || user.isEmailVerified) throw new ApiError(403, "User email is already verified.").asWarn();
        const rateLimitKey = CACHE_KEYS.EMAIL_VERIFICATION_RATE_LIMIT(normalizedEmail);
        const accepted = await CacheService.setIfAbsent(rateLimitKey, "1", CACHE_TTL.EMAIL_VERIFICATION_RATE_LIMIT);
        if (!accepted) throw new ApiError(429, "Too many email verification attempts. Please wait a minute before requesting another link.").asWarn();
        const userIdString = user._id.toString();
        const rawVerificationToken = crypto.randomBytes(32).toString("hex");
        const hashedToken = crypto.createHash("sha256").update(rawVerificationToken).digest("hex");
        await CacheService.set(CACHE_KEYS.EMAIL_VERIFICATION_TOKEN(hashedToken), userIdString, CACHE_TTL.EMAIL_VERIFICATION_TOKEN);
        const verificationUrl = `${serverConfig.frontendUrl}/verify-email?token=${rawVerificationToken}`;
        await mainQueue.add(GET_JOB_NAME.sendVerificationEmail, { encryptedPayload: await encryptQueuePayload({ email: normalizedEmail, verificationUrl }) });
        return null;
    },
};
```

## File: src/modules/battle/battle.service.js
```javascript
import { randomInt, randomUUID } from "node:crypto";
import { ApiError } from "../../utils/ApiError.js";
import { redis } from "../../config/redis.js";
import { mainQueue } from "../../queues/main.queue.js";
import { getBattleNamespace } from "../../socket/index.js";
import { AppLogger } from "../../utils/logger.js";
import { User } from "../../models/user.model.js";
import { BATTLE_EVENTS, BATTLE_FORFEIT, BATTLE_JOBS, BATTLE_TTL_SECONDS } from "./battle.constants.js";
import { getBattleQuestions } from "./battle.questions.js";
import { createBattleState } from "./battle.state.js";
import { scheduleNextQuestion } from "./battle.jobs.js";
import {
    BATTLE_KEYS,
    ACTIVATE_MATCH_SCRIPT,
    CLAIM_FRIEND_MATCH_SCRIPT,
    CLAIM_WAITING_REQUEST_SCRIPT,
    CLEAN_WAITING_SCRIPT,
    MATCH_OR_QUEUE_SCRIPT,
    ROLLBACK_MATCH_SCRIPT,
    STORE_JOB_ID_SCRIPT,
    redisCall
} from "./battle.redis.js";
import { cancelMatchmaking } from "./battle.matchmaking-cancel.js";
import { getUsersBadgeMap } from "../profile/badges/badge.redis.js";
const USER_KEY_PREFIX = "battle:user:";
const removeJob = async (jobId) => {
    if (!jobId) return;
    const job = await mainQueue.getJob(jobId);
    if (!job) return;
    const state = await job.getState();
    if (state === "delayed" || state === "waiting" || state === "waiting-children") {
        await job.remove();
    }
};
const queueBotMatchJob = async (userId, queueKey, marker, subjectCode, chapter) => {
    const jobId = `battle-bot-match-${userId}-${marker.slice(-36)}`;
    let job;
    try {
        job = await mainQueue.add(
            BATTLE_JOBS.MATCHUP_WITH_BOT,
            { userId, queueKey, marker, subjectCode, chapter },
            {
                jobId,
                delay: randomInt(
                    BATTLE_TTL_SECONDS.BOT_MATCH_MIN_DELAY,
                    BATTLE_TTL_SECONDS.BOT_MATCH_MAX_DELAY + 1
                ) * 1000,
                attempts: 3,
                backoff: { type: "exponential", delay: 5000 },
                removeOnComplete: true,
                removeOnFail: true
            }
        );
        const stored = await redisCall(
            STORE_JOB_ID_SCRIPT,
            [BATTLE_KEYS.waiting(userId), BATTLE_KEYS.matchupWithBotJob(userId)],
            [marker, job.id, String(BATTLE_TTL_SECONDS.JOB_ID)]
        );
        if (!stored) {
            await removeJob(job.id);
            return false;
        }
        return { status: "waiting" };
    } catch (error) {
        if (job) await removeJob(job.id);
        await redisCall(
            CLEAN_WAITING_SCRIPT,
            [BATTLE_KEYS.waiting(userId), BATTLE_KEYS.matchupWithBotJob(userId)],
            [userId, marker, job?.id || ""]
        );
        throw error;
    }
};
const waitingResponse = (marker) => ({
    statusCode: 202,
    data: { status: "waiting", searchId: marker.slice(marker.lastIndexOf("|") + 1) },
    message: "Searching for an opponent."
});
const emitBattleStarted = async (battleId, players, subjectCode, chapter, questions, options = {}) => {
    if (await redis.exists(BATTLE_KEYS.cancelledBattle(battleId))) return false;
    const state = createBattleState({
        battleId,
        subjectCode,
        chapter,
        questions,
        players,
        isFriendBattle: options.isFriendBattle === true
    });
    await redis.set(
        BATTLE_KEYS.payload(battleId),
        JSON.stringify(state),
        "EX",
        BATTLE_TTL_SECONDS.BATTLE_STATE
    );
    await redis.sadd("battle:active:ids", battleId);
    const namespace = getBattleNamespace();
    try {
        const socketKeys = players.map((player) => BATTLE_KEYS.socket(player._id));
        const lockKeys = players.map((player) => BATTLE_KEYS.socketLock(player._id));
        const [socketValues, lockValues] = await Promise.all([
            redis.mget(socketKeys),
            redis.mget(lockKeys)
        ]);
        const socketIds = await Promise.all(players.map(async (player, index) => {
            const socketId = socketValues[index];
            const lockId = lockValues[index];
            if (!socketId || socketId !== lockId || socketId !== player.socketId) {
                throw new ApiError(409, "A player disconnected while the battle was being created.");
            }
            const connectedSockets = await namespace.in(socketId).fetchSockets();
            if (!connectedSockets.some((socket) => socket.id === socketId)) {
                throw new ApiError(409, "A player disconnected while the battle was being created.");
            }
            return socketId;
        }));
        const activated = await redisCall(
            ACTIVATE_MATCH_SCRIPT,
            [
                ...players.map(({ _id }) => BATTLE_KEYS.inBattle(_id)),
                BATTLE_KEYS.cancelledBattle(battleId)
            ],
            [battleId, String(BATTLE_TTL_SECONDS.BATTLE_STATE)]
        );
        if (!activated) throw new ApiError(409, "Battle match expired before it could start.");
        await scheduleNextQuestion(
            battleId,
            -1,
            BATTLE_TTL_SECONDS.BATTLE_START_DELAY * 1000
        );
        const [cancelled, payloadExists, ...playerBattles] = await Promise.all([
            redis.exists(BATTLE_KEYS.cancelledBattle(battleId)),
            redis.exists(BATTLE_KEYS.payload(battleId)),
            ...players.map(({ _id }) => redis.get(BATTLE_KEYS.inBattle(_id)))
        ]);
        if (cancelled || !payloadExists || playerBattles.some((matchId) => matchId !== battleId)) {
            return false;
        }
        if (await redis.exists(BATTLE_KEYS.cancelledBattle(battleId))) {
            return false;
        }
        players.forEach(({ _id }) => namespace.to(_id).emit(BATTLE_EVENTS.STARTING_BATTLE, {
            battleId,
            yourUserId: _id,
            requestId: options.matchRequestIds?.[_id] || null,
            players: players.map(({ _id, username, tier, avatar_url }) => ({
                userId: _id,
                username,
                tier,
                avatar_url: avatar_url || null,
                isBot: false
            })),
            total_questions: state.total_questions
        }));
        return true;
    } catch (error) {
        const wasCancelled = await redis.exists(BATTLE_KEYS.cancelledBattle(battleId));
        await redisCall(
            ROLLBACK_MATCH_SCRIPT,
            [BATTLE_KEYS.payload(battleId), ...players.map(({ _id }) => BATTLE_KEYS.inBattle(_id))],
            [battleId]
        );
        if (wasCancelled) return false;
        await Promise.all(players.map(async (player) => {
            try {
                namespace.to(player._id).emit("BATTLE_ERROR", {
                    message: "Battle could not be started. Please try again."
                });
            } catch (notifyError) {
                AppLogger.error("Failed to notify player of matchmaking rollback", notifyError, {
                    component: "battle-matchmaking",
                    userId: player._id,
                    battleId
                });
            }
        }));
        throw error;
    }
};
export const BattleService = {
    async start({ user, subjectCode, chapter, requestId }) {
        const userId = user?._id?.toString();
        if (!userId) throw new ApiError(401, "Authentication required.");
        const matchmakingRequestId = requestId || randomUUID();
        if (await redis.exists(BATTLE_KEYS.forfeitBlocked(userId))) {
            throw new ApiError(
                429,
                `Matchmaking is restricted after repeated forfeits. Try again in ${BATTLE_FORFEIT.RESTRICTION_SECONDS / 60} minutes.`
            );
        }
        const [socketId, socketLock] = await Promise.all([
            redis.get(BATTLE_KEYS.socket(userId)),
            redis.get(BATTLE_KEYS.socketLock(userId))
        ]);
        if (!socketId || socketId !== socketLock) {
            throw new ApiError(409, "Connect to the battle socket before matchmaking.");
        }
        const userSockets = await getBattleNamespace().in(socketId).fetchSockets();
        if (!userSockets.some((socket) => socket.id === socketId)) {
            throw new ApiError(409, "The battle socket is no longer connected.");
        }
        const queueKey = BATTLE_KEYS.queue(subjectCode, chapter);
        const battleId = `battle-${randomUUID()}`;
        const [activeBattle, existingQueue] = await Promise.all([
            redis.get(BATTLE_KEYS.inBattle(userId)),
            redis.get(BATTLE_KEYS.waiting(userId))
        ]);
        if (activeBattle) throw new ApiError(409, "You are already in a battle.");
        if (existingQueue) {
            if (!existingQueue.startsWith(`${queueKey}|`)) {
                const activeRequestId = await redis.get(BATTLE_KEYS.searchRequest(userId));
                await cancelMatchmaking(
                    userId,
                    activeRequestId || `orphaned-search-${battleId}`
                );
            }
            if (existingQueue.startsWith(`${queueKey}|`)) {
                const [claimStatus] = await redisCall(
                    CLAIM_WAITING_REQUEST_SCRIPT,
                    [
                        BATTLE_KEYS.waiting(userId),
                        BATTLE_KEYS.cancelRequest(userId, matchmakingRequestId),
                        BATTLE_KEYS.searchRequest(userId)
                    ],
                    [
                        existingQueue,
                        matchmakingRequestId,
                        String(BATTLE_TTL_SECONDS.BATTLE_OPPONENT)
                    ]
                );
                if (claimStatus === "CANCELLED") {
                    throw new ApiError(409, "This matchmaking request was cancelled.");
                }
                if (claimStatus !== "CLAIMED") {
                    throw new ApiError(409, "Matchmaking changed; please retry.");
                }
                const scheduled = await queueBotMatchJob(
                    userId,
                    queueKey,
                    existingQueue,
                    subjectCode,
                    chapter
                );
                if (!scheduled) {
                    const battleId = await redis.get(BATTLE_KEYS.inBattle(userId));
                    if (battleId) {
                        return {
                            statusCode: 200,
                            data: { status: "matched", battleId },
                            message: "Opponent found. Battle is starting."
                        };
                    }
                    throw new ApiError(409, "Matchmaking changed; please retry.");
                }
                return waitingResponse(existingQueue);
            }
        }
        const questions = await getBattleQuestions(subjectCode, chapter);
        const marker = `${queueKey}|${battleId}`;
        const response = await redisCall(
            MATCH_OR_QUEUE_SCRIPT,
            [
                queueKey,
                BATTLE_KEYS.cancelRequest(userId, matchmakingRequestId),
                BATTLE_KEYS.searchRequest(userId)
            ],
            [
                userId,
                battleId,
                marker,
                String(BATTLE_TTL_SECONDS.BATTLE_OPPONENT),
                String(BATTLE_TTL_SECONDS.BATTLE_OPPONENT),
                USER_KEY_PREFIX,
                String(Date.now()),
                matchmakingRequestId
            ]
        );
        if (response[0] === "CANCELLED") {
            throw new ApiError(409, "This matchmaking request was cancelled.");
        }
        if (response[0] === "OFFLINE") throw new ApiError(409, "The battle socket is no longer connected.");
        if (response[0] === "IN_BATTLE") throw new ApiError(409, "You are already in a battle.");
        if (response[0] === "PROFILE_MISSING") throw new ApiError(409, "Battle socket profile is unavailable. Reconnect and try again.");
        if (response[0] === "WAITING" || response[0] === "QUEUED") {
            const waitingMarker = response[1] || marker;
            if (!waitingMarker.startsWith(`${queueKey}|`)) {
                throw new ApiError(409, "You are already searching in another battle queue.");
            }
            const scheduled = await queueBotMatchJob(
                userId,
                queueKey,
                waitingMarker,
                subjectCode,
                chapter
            );
            if (!scheduled) {
                const activeBattle = await redis.get(BATTLE_KEYS.inBattle(userId));
                if (activeBattle) {
                    return {
                        statusCode: 200,
                        data: { status: "matched", battleId: activeBattle },
                        message: "Opponent found. Battle is starting."
                    };
                }
                throw new ApiError(409, "Matchmaking changed; please retry.");
            }
            return waitingResponse(waitingMarker);
        }
        if (response[0] !== "MATCH") {
            throw new Error(`Unexpected matchmaking result: ${response[0]}`);
        }
        const [, matchedBattleId, opponentId, , opponentNoOpponentJob, opponentBotJob,
            requesterProfile, opponentProfile, requesterMatchRequestId, opponentMatchRequestId] = response;
        const players = [];
        try {
            players.push(
                { ...JSON.parse(requesterProfile), socketId },
                { ...JSON.parse(opponentProfile), socketId: response[3] }
            );
            await Promise.all([
                removeJob(opponentNoOpponentJob),
                removeJob(opponentBotJob)
            ]);
            const started = await emitBattleStarted(
                matchedBattleId,
                players,
                subjectCode,
                chapter,
                questions,
                {
                    matchRequestIds: {
                        [userId]: requesterMatchRequestId || matchmakingRequestId,
                        [opponentId]: opponentMatchRequestId || ""
                    }
                }
            );
            if (!started) {
                return {
                    statusCode: 200,
                    data: { status: "cancelled", battleId: matchedBattleId },
                    message: "Matchmaking was cancelled."
                };
            }
        } catch (error) {
            await redisCall(
                ROLLBACK_MATCH_SCRIPT,
                [
                    BATTLE_KEYS.payload(matchedBattleId),
                    BATTLE_KEYS.inBattle(userId),
                    BATTLE_KEYS.inBattle(opponentId)
                ],
                [matchedBattleId]
            );
            throw error;
        }
        return {
            statusCode: 200,
            data: { status: "matched", battleId: matchedBattleId },
            message: "Opponent found. Battle is starting."
        };
    },
    async cancelSearch({ user, requestId }) {
        const userId = user?._id?.toString();
        if (!userId) throw new ApiError(401, "Authentication required.");
        if (!requestId) throw new ApiError(400, "A matchmaking request ID is required.");
        const result = await cancelMatchmaking(userId, requestId);
        if (result.status === "MATCHED") {
            return {
                statusCode: 200,
                data: { status: "matched", battleId: result.battleId },
                message: "A match was found before matchmaking could be cancelled."
            };
        }
        if (result.status === "MATCH_CANCELLED") {
            if (!result.isBot && result.opponentId) {
                getBattleNamespace().to(result.opponentId).emit(BATTLE_EVENTS.MATCHMAKING_CANCELLED, {
                    battleId: result.battleId,
                    requestId: result.opponentRequestId
                });
            }
            return {
                statusCode: 200,
                data: { status: "cancelled", battleId: result.battleId },
                message: "Matchmaking was cancelled."
            };
        }
        if (result.status === "STALE") {
            return {
                statusCode: 200,
                data: { status: "stale" },
                message: "This matchmaking request is no longer active."
            };
        }
        return {
            statusCode: 200,
            data: { status: "cancelled" },
            message: "Matchmaking was cancelled."
        };
    },
    async startFriend({ requesterId, opponentId, subjectCode, chapter }) {
        if (String(requesterId) === String(opponentId)) throw new ApiError(400, "A player cannot challenge themselves.");
        const [requester, opponent] = await Promise.all([
            User.findById(requesterId).select("_id username tier avatar profile"),
            User.findById(opponentId).select("_id username tier avatar profile")
        ]);
        if (!requester || !opponent) throw new ApiError(404, "Battle player not found.");
        const [requesterSocket, opponentSocket, requesterBattle, opponentBattle] = await redis.mget([
            BATTLE_KEYS.socket(requesterId),
            BATTLE_KEYS.socket(opponentId),
            BATTLE_KEYS.inBattle(requesterId),
            BATTLE_KEYS.inBattle(opponentId)
        ]);
        if (!requesterSocket || !opponentSocket) throw new ApiError(409, "Both players must be connected to the battle socket.");
        if (requesterBattle || opponentBattle) throw new ApiError(409, "A player is already in a battle.");
        const badgeMap = await getUsersBadgeMap([requesterId, opponentId]);
        const questions = await getBattleQuestions(subjectCode, chapter);
        const battleId = `battle-${randomUUID()}`;
        const claimed = await redisCall(
            CLAIM_FRIEND_MATCH_SCRIPT,
            [BATTLE_KEYS.inBattle(requesterId), BATTLE_KEYS.inBattle(opponentId)],
            [battleId, String(BATTLE_TTL_SECONDS.BATTLE_STATE)]
        );
        if (!claimed) throw new ApiError(409, "A player is already in a battle.");
        const started = await emitBattleStarted(battleId, [
            {
                _id: requester._id.toString(),
                username: requester.username,
                tier: requester.tier,
                avatar_url: requester.avatar?.url,
                badge: badgeMap[String(requesterId)] || { hasBadge: false, code: null },
                socketId: requesterSocket
            },
            {
                _id: opponent._id.toString(),
                username: opponent.username,
                tier: opponent.tier,
                avatar_url: opponent.avatar?.url,
                badge: badgeMap[String(opponentId)] || { hasBadge: false, code: null },
                socketId: opponentSocket
            }
        ], subjectCode, chapter, questions, { isFriendBattle: true });
        if (!started) throw new ApiError(409, "Friend battle could not be started.");
        return { battleId };
    }
};
```

## File: src/modules/battle-friend/battle-friend.service.js
```javascript
/*
 * Invite notification type: "friend_battle_request".
 * Stored payload: { requestId, matchId, senderId, senderUsername, senderAvatar, subjectCode, chapter, online, expiresIn, expiresAt }.
 * Accept endpoint: POST /api/v1/friend-battles/:requestId/accept; no socket accept event.
 * Expiry timing: Redis EX 120s (120,000ms); no separate cancel job.
 * Notification click URL: /battle?battleRequestId=<payload.requestId>.
 * "Expired" fires when the Redis invite key, whose TTL starts at create-time SET, no longer exists when accept/reject runs.
 */
import { randomUUID } from "node:crypto";
import { redis } from "../../config/redis.js";
import { ApiError } from "../../utils/ApiError.js";
import { User } from "../../models/user.model.js";
import { UserService } from "../user/user.service.js";
import { NotificationService } from "../notification/notification.service.js";
import { BATTLE_KEYS } from "../battle/battle.redis.js";
import { BattleService } from "../battle/battle.service.js";
import { getBattleNamespace } from "../../socket/index.js";
const key = (id) => `battle:friend-request:${id}`;
const acceptedKey = (id) => `battle:friend-request-result:${id}`;
const processingKey = (id) => `battle:friend-request-processing:${id}`;
const requesterIndexKey = (userId) => `battle:friend-request-sender:${userId}`;
const ttl = 120;
const requesterIndexTtl = ttl + 30;
const claimInviteScript = `
local invite = redis.call('GET', KEYS[1])
if not invite then return nil end
local pttl = redis.call('PTTL', KEYS[1])
redis.call('DEL', KEYS[1])
redis.call('SET', KEYS[2], invite, 'PX', pttl)
return {invite, tostring(pttl)}
`;
export const FriendBattleService = {
    async create(userId, targetId, subjectCode, chapter) {
        if (!(await UserService.isFriend(userId, targetId))) throw new ApiError(403, "You can challenge only friends.");
        if (await redis.exists(BATTLE_KEYS.inBattle(userId)) || await redis.exists(BATTLE_KEYS.inBattle(targetId))) throw new ApiError(409, "A player is already in a battle.");
        const senderSocketId = await redis.get(BATTLE_KEYS.socket(userId));
        if (!senderSocketId) throw new ApiError(409, "Connect to the battle before sending an invitation.");
        const requestId = randomUUID();
        const sender = await User.findById(userId).select("_id username avatar").lean();
        if (!sender) throw new ApiError(404, "Battle requester not found.");
        const online = Boolean(await redis.get(BATTLE_KEYS.socket(targetId)));
        const expiresAt = new Date(Date.now() + ttl * 1000).toISOString();
        const request = { requestId, from: String(userId), to: String(targetId), subjectCode, chapter };
        const created = await redis.eval(
            `if redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2], 'NX') then
                redis.call('SADD', KEYS[2], ARGV[3])
                redis.call('EXPIRE', KEYS[2], ARGV[4])
                return 1
             end
             return 0`,
            2,
            key(requestId),
            requesterIndexKey(userId),
            JSON.stringify(request),
            String(ttl),
            requestId,
            String(requesterIndexTtl)
        );
        if (!created) throw new ApiError(409, "Battle invitation could not be created.");
        try {
            await NotificationService.create({
                recipient: targetId,
                actor: userId,
                type: "friend_battle_request",
                payload: {
                    requestId,
                    matchId: requestId,
                    senderId: String(sender._id),
                    senderUsername: sender.username,
                    senderAvatar: sender.avatar?.url || null,
                    subjectCode,
                    chapter,
                    online,
                    expiresIn: ttl,
                    expiresAt
                }
            });
            const [currentSocketId, inviteActive, alreadyAccepted] = await Promise.all([
                redis.get(BATTLE_KEYS.socket(userId)),
                redis.exists(key(requestId)),
                redis.exists(acceptedKey(requestId))
            ]);
            if (currentSocketId !== senderSocketId && !alreadyAccepted) {
                await this.cancelPendingForUser(userId);
                await redis.srem(requesterIndexKey(userId), requestId);
                await NotificationService.resolveFriendBattleRequest(
                    requestId,
                    userId,
                    "friend_battle_abandoned",
                    "requester_disconnected"
                );
                throw new ApiError(409, "Your battle connection closed; the invitation was cancelled.");
            }
            if (!inviteActive && !alreadyAccepted) {
                await redis.srem(requesterIndexKey(userId), requestId);
                await NotificationService.resolveFriendBattleRequest(
                    requestId,
                    userId,
                    "friend_battle_abandoned",
                    "expired"
                );
                throw new ApiError(410, "Battle invitation expired before it could be delivered.");
            }
        } catch (error) {
            const active = await redis.get(key(requestId));
            if (active) {
                await redis.del(key(requestId));
                await redis.srem(requesterIndexKey(userId), requestId);
            }
            throw error;
        }
        return { requestId, matchId: requestId, online, expiresIn: ttl, expiresAt };
    },
    async cancel(userId, requestId) {
        const rawResult = await redis.eval(
            claimInviteScript,
            2,
            key(requestId),
            processingKey(requestId),
            "300000" // 300 seconds in milliseconds for PX
        );
        if (!rawResult) {
            if (await redis.exists(processingKey(requestId))) {
                throw new ApiError(409, "Battle invitation is already being processed.");
            }
            return { requestId, status: "expired" };
        }
        const raw = rawResult[0];
        const remainingPttl = Number(rawResult[1]);
        const request = JSON.parse(raw);
        if (request.from !== String(userId)) {
            // FIX: Restore the exact remaining TTL instead of resetting to 120s
            if (remainingPttl > 0) {
                await redis.set(key(requestId), raw, "PX", remainingPttl, "NX");
            }
            await redis.del(processingKey(requestId));
            throw new ApiError(403, "Only the requester can cancel this request.");
        }
        // ... (rest of the function remains exactly the same) ...
        try {
            await redis.srem(requesterIndexKey(userId), requestId);
            await NotificationService.resolveFriendBattleRequest(requestId, userId, "friend_battle_abandoned", "cancelled");
        } finally {
            await redis.del(processingKey(requestId));
        }
        return { requestId, status: "cancelled" };
    },
    async cancelPendingForUser(userId) {
        const requestIds = await redis.smembers(requesterIndexKey(userId));
        if (!requestIds.length) return { cancelled: 0 };
        let cancelled = 0;
        // FIX 1: Batch check which requests are currently being processed (1 network trip)
        const checkPipeline = redis.pipeline();
        for (const requestId of requestIds) {
            checkPipeline.exists(processingKey(requestId));
        }
        const processingResults = await checkPipeline.exec();
        // FIX 2: Batch fetch and delete the non-processing invites (1 network trip)
        const deletePipeline = redis.pipeline();
        const validRequestIds = [];
        for (let i = 0; i < requestIds.length; i++) {
            const isProcessing = processingResults[i][1] === 1;
            if (!isProcessing) {
                deletePipeline.getdel(key(requestIds[i]));
                validRequestIds.push(requestIds[i]);
            }
        }
        if (validRequestIds.length === 0) return { cancelled: 0 };
        const deleteResults = await deletePipeline.exec();
        // FIX 3: Batch check edge cases for invites that returned null (1 network trip)
        const edgeCasePipeline = redis.pipeline();
        const nullRequestIds = [];
        for (let i = 0; i < validRequestIds.length; i++) {
            if (deleteResults[i][1] === null) {
                edgeCasePipeline.exists(acceptedKey(validRequestIds[i]));
                edgeCasePipeline.exists(processingKey(validRequestIds[i]));
                nullRequestIds.push(validRequestIds[i]);
            }
        }
        let edgeCaseResults = [];
        if (nullRequestIds.length > 0) {
            edgeCaseResults = await edgeCasePipeline.exec();
        }
        // 4. Process the results in memory (Zero extra network trips)
        let nullIndex = 0;
        for (let i = 0; i < validRequestIds.length; i++) {
            const requestId = validRequestIds[i];
            const raw = deleteResults[i][1];
            if (!raw) {
                const isAccepted = edgeCaseResults[nullIndex][1] === 1;
                const isProcessing = edgeCaseResults[nullIndex + 1][1] === 1;
                nullIndex += 2;
                if (isAccepted) {
                    await redis.srem(requesterIndexKey(userId), requestId);
                    continue;
                }
                if (isProcessing) continue;
                await redis.srem(requesterIndexKey(userId), requestId);
                await NotificationService.resolveFriendBattleRequest(
                    requestId,
                    userId,
                    "friend_battle_abandoned",
                    "expired"
                );
                continue;
            }
            const request = JSON.parse(raw);
            if (request.from !== String(userId)) continue;
            await redis.srem(requesterIndexKey(userId), requestId);
            await NotificationService.resolveFriendBattleRequest(
                requestId,
                userId,
                "friend_battle_abandoned",
                "requester_disconnected"
            );
            cancelled += 1;
        }
        return { cancelled };
    },
    async accept(userId, requestId) {
        const acceptedRaw = await redis.get(acceptedKey(requestId));
        if (acceptedRaw) return JSON.parse(acceptedRaw);
        const raw = await redis.eval(
            claimInviteScript,
            2,
            key(requestId),
            processingKey(requestId),
            "300"
        );
        if (!raw) {
            const completedRaw = await redis.get(acceptedKey(requestId));
            if (completedRaw) return JSON.parse(completedRaw);
            if (await redis.exists(processingKey(requestId))) {
                throw new ApiError(409, "Battle invitation is already being processed.");
            }
            throw new ApiError(410, "Battle request expired.");
        }
        const request = JSON.parse(raw);
        if (request.to !== String(userId)) {
            await redis.set(key(requestId), raw, "EX", ttl, "NX");
            await redis.del(processingKey(requestId));
            throw new ApiError(403, "This battle request is not for you.");
        }
        let isFriend;
        try {
            isFriend = await UserService.isFriend(userId, request.from);
        } catch (error) {
            try {
                const requesterSocketId = await redis.get(BATTLE_KEYS.socket(request.from));
                if (requesterSocketId) {
                    await redis.set(key(requestId), raw, "EX", ttl, "NX");
                } else {
                    await redis.srem(requesterIndexKey(request.from), requestId);
                    await NotificationService.resolveFriendBattleRequest(
                        requestId,
                        request.from,
                        "friend_battle_abandoned",
                        "requester_disconnected"
                    );
                }
            } finally {
                await redis.del(processingKey(requestId));
            }
            throw error;
        }
        if (!isFriend) {
            await redis.srem(requesterIndexKey(request.from), requestId);
            await redis.del(processingKey(requestId));
            await NotificationService.resolveFriendBattleRequest(
                requestId,
                request.from,
                "friend_battle_abandoned",
                "friendship_ended"
            );
            throw new ApiError(409, "Friendship is no longer active.");
        }
        let result;
        try {
            result = await BattleService.startFriend({
                requesterId: request.from,
                opponentId: request.to,
                subjectCode: request.subjectCode,
                chapter: request.chapter
            });
        } catch (error) {
            const requesterSocketId = await redis.get(BATTLE_KEYS.socket(request.from));
            if (requesterSocketId) {
                await redis.set(key(requestId), raw, "EX", ttl, "NX");
            } else {
                await redis.srem(requesterIndexKey(request.from), requestId);
                await NotificationService.resolveFriendBattleRequest(
                    requestId,
                    request.from,
                    "friend_battle_abandoned",
                    "requester_disconnected"
                );
            }
            await redis.del(processingKey(requestId));
            throw error;
        }
        const response = {
            matchId: result.battleId,
            battleId: result.battleId,
            roomId: result.battleId,
            opponent: { userId: String(request.from) },
            subject: { code: request.subjectCode, chapter: request.chapter },
            expiresAt: null
        };
        await redis.set(acceptedKey(requestId), JSON.stringify(response), "EX", 300);
        await redis.srem(requesterIndexKey(request.from), requestId);
        await redis.del(processingKey(requestId));
        await NotificationService.resolveFriendBattleRequest(
            requestId,
            request.from,
            "friend_battle_accepted",
            "accepted"
        );
        await NotificationService.create({
            recipient: request.from,
            actor: userId,
            type: "friend_battle_accepted",
            payload: { requestId, matchId: result.battleId, battleId: result.battleId }
        });
        return response;
    },
    async reject(userId, requestId) {
        const raw = await redis.eval(
            claimInviteScript,
            2,
            key(requestId),
            processingKey(requestId),
            "300"
        );
        if (!raw) {
            if (await redis.exists(processingKey(requestId))) {
                throw new ApiError(409, "Battle invitation is already being processed.");
            }
            throw new ApiError(410, "Battle request expired.");
        }
        const request = JSON.parse(raw);
        if (request.to !== String(userId)) {
            await redis.set(key(requestId), raw, "EX", ttl, "NX");
            await redis.del(processingKey(requestId));
            throw new ApiError(403, "This battle request is not for you.");
        }
        try {
            await redis.srem(requesterIndexKey(request.from), requestId);
            await NotificationService.resolveFriendBattleRequest(
                requestId,
                request.from,
                "friend_battle_rejected",
                "rejected"
            );
            getBattleNamespace()?.to(request.from).emit("FRIEND_BATTLE_REJECTED", { requestId });
            await NotificationService.create({
                recipient: request.from,
                actor: userId,
                type: "friend_battle_rejected",
                payload: { requestId, reason: "rejected" }
            });
        } finally {
            await redis.del(processingKey(requestId));
        }
        return { rejected: true, requestId };
    }
};
```

## File: src/modules/chat/chat.service.js
```javascript
import { Chat, Message } from "../../models/chat.model.js";
import mongoose from "mongoose";
import { UserService } from "../user/user.service.js";
import { User } from "../../models/user.model.js";
import { redis } from "../../config/redis.js";
import { ApiError } from "../../utils/ApiError.js";
import { NotificationService } from "../notification/notification.service.js";
import { CHAT_CONFIG } from "./chat.constants.js";
import { AppLogger } from "../../utils/logger.js";
const pair = (a, b) => [String(a), String(b)].sort();
const chatKey = (a, b) => pair(a, b).join(":");
const rateKey = (a) => `chat:rate:${a}`;
const presenceKey = (userId, otherUserId) => `chat:active:${userId}:${otherUserId}`;
const cleanText = (text) => typeof text === "string" && text.trim().length > 0 && text.length <= CHAT_CONFIG.MAX_MESSAGE_LENGTH && !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text);
const validateUserId = (id) => {
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Chat user id is invalid.");
    return String(id);
};
const normalizeMessages = (messages) => messages.map((message) => ({
    ...message,
    _id: String(message._id),
    sender: String(message.sender),
    createdAt: message.createdAt
}));
export const ChatService = {
    async setPresence(userId, otherUserId) {
        validateUserId(userId);
        validateUserId(otherUserId);
        if (!(await UserService.isFriend(userId, otherUserId))) {
            throw new ApiError(403, "You can chat only with friends.");
        }
        await redis.set(presenceKey(userId, otherUserId), "1", "EX", 120);
    },
    async clearPresence(userId, otherUserId) {
        if (mongoose.isValidObjectId(userId) && mongoose.isValidObjectId(otherUserId)) {
            await redis.del(presenceKey(userId, otherUserId));
        }
    },
    async isViewingConversation(userId, otherUserId) {
        validateUserId(userId);
        validateUserId(otherUserId);
        return (await redis.exists(presenceKey(userId, otherUserId))) === 1;
    },
    async isFriend(userId, otherId) {
        return UserService.isFriend(userId, otherId);
    },
    async setFriendshipStatus(userId, otherUserId, isFriend) {
        if (!isFriend) {
            const cleanup = await Promise.allSettled([
                this.clearPresence(userId, otherUserId),
                this.clearPresence(otherUserId, userId),
                NotificationService.clearChat(userId, otherUserId),
                NotificationService.clearChat(otherUserId, userId)
            ]);
            for (const result of cleanup) {
                if (result.status === "rejected") {
                    AppLogger.error("Chat state cleanup failed after friendship ended", result.reason, {
                        component: "chat-friendship",
                        userId: String(userId),
                        otherUserId: String(otherUserId)
                    });
                }
            }
        }
        try {
            const { getChatNamespace } = await import("../../socket/index.js");
            const namespace = getChatNamespace();
            namespace.to(String(userId)).emit("chat:friendship-status", {
                userId: String(otherUserId),
                isFriend
            });
            namespace.to(String(otherUserId)).emit("chat:friendship-status", {
                userId: String(userId),
                isFriend
            });
        } catch (error) {
            AppLogger.warn("Chat friendship status event could not be delivered", {
                component: "chat-friendship",
                userId: String(userId),
                otherUserId: String(otherUserId),
                error: error.message
            });
        }
    },
    async snapshot(userId, otherId) {
        validateUserId(userId);
        validateUserId(otherId);
        if (!(await UserService.isFriend(userId, otherId))) throw new ApiError(403, "You can chat only with friends.");
        const key = chatKey(userId, otherId);
        // 🚀 OPTIMIZATION: Fetch from the separate Message collection (newest first).
        const newMessages = await Message.find({ chatKey: key })
            .sort({ createdAt: -1 })
            .limit(CHAT_CONFIG.HISTORY_LIMIT)
            .lean();
        let messages = newMessages;
        // 🛡️ SMART LEGACY FALLBACK: If the new collection doesn't have enough messages 
        // to fill the history limit, we seamlessly pull the remainder from the old 
        // embedded array. This guarantees ZERO data loss during the transition period.
        if (newMessages.length < CHAT_CONFIG.HISTORY_LIMIT) {
            const chat = await Chat.findOne({
                $or: [{ chatKey: key }, { participants: pair(userId, otherId) }]
            }).select('messages').lean();
            if (chat?.messages?.length > 0) {
                const needed = CHAT_CONFIG.HISTORY_LIMIT - newMessages.length;
                // Get the newest 'needed' messages from the legacy array
                const legacyMessages = chat.messages.slice(-needed);
                // newMessages is newest-first. Reverse it to oldest-first so it 
                // concatenates chronologically after the legacy messages.
                messages = [...legacyMessages, ...newMessages.reverse()];
            }
        } else {
            // If we have enough new messages, just reverse them to chronological order
            messages = newMessages.reverse();
        }
        await NotificationService.clearChat(userId, otherId);
        return normalizeMessages(messages);
    },
    async send(senderId, recipientId, text) {
        validateUserId(senderId);
        validateUserId(recipientId);
        if (!cleanText(text)) throw new ApiError(400, "Message must be 1 to 500 text or emoji characters.");
        if (!(await UserService.isFriend(senderId, recipientId))) throw new ApiError(403, "You can chat only with friends.");
        const count = await redis.incr(rateKey(senderId));
        if (count === 1) await redis.expire(rateKey(senderId), CHAT_CONFIG.RATE_WINDOW_SECONDS);
        if (count > CHAT_CONFIG.RATE_LIMIT) throw new ApiError(429, "Chat rate limit reached.");
        const participants = pair(senderId, recipientId);
        const key = chatKey(senderId, recipientId);
        // 🚀 OPTIMIZATION: Atomic lightweight upsert for the Chat document.
        try {
            await Chat.updateOne(
                { chatKey: key },
                { $set: { chatKey: key }, $setOnInsert: { participants } },
                { upsert: true, setDefaultsOnInsert: true }
            );
        } catch (error) {
            if (error?.code !== 11000) throw error;
            // Race condition caught: The other request created it first. This is fine.
        }
        // 🚀 OPTIMIZATION: Insert the message into the separate Message collection.
        // This is an O(1) append operation with zero document rewriting.
        const message = await Message.create({
            chatKey: key,
            sender: senderId,
            text: text.trim()
        });
        // 🧹 BACKGROUND CLEANUP: Asynchronously trim old messages to prevent unbounded growth.
        // We only trigger this when the count exceeds the limit + 50 to avoid running it on every message.
        Message.countDocuments({ chatKey: key }).then(async (total) => {
            if (total > CHAT_CONFIG.HISTORY_LIMIT + 50) {
                const toDelete = await Message.find({ chatKey: key })
                    .sort({ createdAt: -1 })
                    .skip(CHAT_CONFIG.HISTORY_LIMIT)
                    .select("_id")
                    .lean();
                if (toDelete.length) {
                    await Message.deleteMany({ _id: { $in: toDelete.map(m => m._id) } });
                }
            }
        }).catch(() => { }); // Fire and forget
        return normalizeMessages([message])[0];
    },
    list(userId, otherId) {
        return this.snapshot(userId, otherId);
    },
};
```

## File: src/modules/leaderboard/leaderboard.service.js
```javascript
import { User } from "../../models/user.model.js";
import { BattleReport } from "../../models/battleReport.model.js";
import { BATTLE_TIMEZONE } from "../battle/battle.constants.js";
import { isStreakActive } from "../../utils/streak.js";
// NEW: Badge Enrichment Imports
import { attachBadgesToUsers } from "../../utils/enrichBadges.js";
import { getUsersBadgeMap } from "../profile/badges/badge.redis.js";
const TOP_LIMIT = 10;
const countValue = (value) => Math.max(0, Number(value) || 0);
export const buildLeaderboardBattleStats = (report) => {
    const answeredQuestions = countValue(report?.performance?.answered_questions);
    const correctAnswers = countValue(report?.performance?.correct_answers);
    return {
        totalBattles: countValue(report?.battle_count?.total),
        wins: countValue(report?.battle_count?.win),
        losses: countValue(report?.battle_count?.losses),
        draws: countValue(report?.battle_count?.draw),
        answeredQuestions,
        correctAnswers,
        wrongAnswers: countValue(report?.performance?.wrong_answers),
        accuracy: answeredQuestions
            ? Math.round((correctAnswers / answeredQuestions) * 10000) / 100
            : 0
    };
};
export const LeaderboardService = {
    async dashboard(userId) {
        const [entries, mine] = await Promise.all([
            LeaderboardService.top(5),
            LeaderboardService.me(userId)
        ]);
        return { entries, mine };
    },
    // NEW CODE:
    async top(limit = TOP_LIMIT) {
        const safeLimit = Math.max(1, Math.min(TOP_LIMIT, Number(limit) || TOP_LIMIT));
        // 🚀 OPTIMIZATION: Reduced multiplier from 3x to 2x.
        // In practice, <10% of users are banned, so 2x is more than sufficient.
        // This cuts unnecessary $lookup operations in half.
        const leadersRaw = await BattleReport.aggregate([
            { $match: { battle_points: { $gt: 0 } } },
            { $sort: { battle_points: -1, user_id: 1 } },
            { $limit: safeLimit * 2 }, // 🚀 Changed from safeLimit * 3
            {
                $lookup: {
                    from: User.collection.name,
                    let: { userId: "$user_id" },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$_id", "$$userId"] }, status: "ACTIVE" } },
                        { $project: { username: 1, avatar: 1 } }
                    ],
                    as: "user"
                }
            },
            { $unwind: "$user" }, // Filters out inactive users
            { $limit: safeLimit },
            {
                $project: {
                    _id: 0,
                    userId: "$user._id",
                    username: "$user.username",
                    avatarUrl: { $ifNull: ["$user.avatar.url", null] },
                    battleScore: "$battle_points"
                }
            }
        ]);
        // 2. Fetch total count separately (Much faster than $facet)
        const countResult = await BattleReport.aggregate([
            { $match: { battle_points: { $gt: 0 } } },
            {
                $lookup: {
                    from: User.collection.name,
                    let: { userId: "$user_id" },
                    pipeline: [
                        { $match: { $expr: { $eq: ["$_id", "$$userId"] }, status: "ACTIVE" } },
                        { $project: { _id: 1 } }
                    ],
                    as: "user"
                }
            },
            { $unwind: "$user" },
            { $count: "total" }
        ]);
        const positiveCount = countResult[0]?.total || 0;
        const leaders = leadersRaw.map((entry, index) => ({
            ...entry,
            userId: String(entry.userId),
            position: index + 1,
            battleScore: Number(entry.battleScore) || 0
        }));
        const zeroUsers = leaders.length < safeLimit
            ? await User.find({
                status: "ACTIVE",
                _id: { $nin: leaders.map((entry) => entry.userId) }
            })
                .select("_id username avatar")
                .sort({ _id: 1 })
                .limit(safeLimit - leaders.length)
                .lean()
            : [];
        const finalLeaderboard = [
            ...leaders,
            ...zeroUsers.map((user, index) => ({
                position: positiveCount + index + 1,
                userId: String(user._id),
                username: user.username,
                avatarUrl: user.avatar?.url || null,
                battleScore: 0
            }))
        ];
        return attachBadgesToUsers(finalLeaderboard);
    },
    async me(userId, { includeBadge = true } = {}) {
        const user = await User.findOne({ _id: userId, status: "ACTIVE" }).select("_id").lean();
        if (!user) {
            return {
                position: null,
                battleScore: 0,
                totalPlayers: 0,
                battleStats: buildLeaderboardBattleStats(null),
                badge: null
            };
        }
        const [totalPlayers, report] = await Promise.all([
            User.countDocuments({ status: "ACTIVE" }),
            BattleReport.findOne({ user_id: userId })
                .select("battle_points battle_count performance streak")
                .lean()
        ]);
        const score = Number(report?.battle_points || 0);
        const [positionResult] = await BattleReport.aggregate([
            { $match: { battle_points: { $gt: score } } },
            {
                $lookup: {
                    from: User.collection.name,
                    localField: "user_id",
                    foreignField: "_id",
                    as: "user"
                }
            },
            { $unwind: "$user" },
            { $match: { "user.status": "ACTIVE" } },
            { $count: "total" }
        ]);
        const positionAbove = positionResult?.total || 0;
        const timezone = report?.streak?.timezone || BATTLE_TIMEZONE;
        const lastMatchDate = report?.streak?.lastMatchDate;
        const currentStreak = isStreakActive(report?.streak, new Date(), timezone)
            ? Number(report?.streak?.currentStreak || 0)
            : 0;
        // NEW: Fetch Badge Data
        const badgeMap = includeBadge ? await getUsersBadgeMap([userId]) : {};
        const badgeData = badgeMap[String(userId)];
        const badgePayload = badgeData || { hasBadge: false, code: null };
        return {
            position: positionAbove + 1,
            battleScore: score,
            totalPlayers,
            currentStreak,
            longestStreak: Number(report?.streak?.longest_streak || 0),
            lastMatchDate: lastMatchDate || null,
            timezone,
            battleStats: buildLeaderboardBattleStats(report),
            badge: badgePayload
        };
    },
};
```

## File: src/modules/notification/notification.service.js
```javascript
import { createHash } from "node:crypto";
import mongoose from "mongoose";
import { Notification } from "../../models/notification.model.js";
import { User } from "../../models/user.model.js";
import { getNotificationNamespace } from "../../socket/index.js";
import { redis } from "../../config/redis.js";
import { AppLogger } from "../../utils/logger.js";
import { relationFrom, resolveFriendStatus } from "../user/friendship.utils.js";
const trimSeen = async (recipient) => {
    const seen = await Notification.find({ recipient, seen: true })
        .sort({ createdAt: -1 }).select("_id").skip(15).lean();
    if (seen.length) await Notification.deleteMany({ _id: { $in: seen.map((item) => item._id) } });
};
const chatNotificationId = (recipient, sender) => new mongoose.Types.ObjectId(
    createHash("sha256").update(`${recipient}:${sender}`).digest("hex").slice(0, 24)
);
const enrichChatPayload = async (payload) => {
    if (!payload?.senderId) return payload;
    if (payload.senderName && payload.senderAvatar !== undefined) return payload;
    const sender = await User.findById(payload.senderId).select("username avatar").lean();
    return {
        ...payload,
        senderName: payload.senderName ?? sender?.username ?? null,
        senderAvatar: payload.senderAvatar !== undefined
            ? payload.senderAvatar
            : (sender?.avatar?.url ?? null)
    };
};
async function removeStaleFriendRequestNotifications(notifications) {
    const requestNotifications = notifications.filter((item) =>
        item.type === "friend_request" && item.actor
    );
    if (!requestNotifications.length) return new Set();
    const userIds = [...new Set(requestNotifications.flatMap((item) => [
        String(item.recipient),
        String(item.actor)
    ]))].filter((id) => mongoose.Types.ObjectId.isValid(id));
    const users = await User.find({ _id: { $in: userIds }, status: "ACTIVE" })
        .select("_id friends")
        .lean();
    const usersById = new Map(users.map((user) => [String(user._id), user]));
    const staleIds = [];
    for (const notification of requestNotifications) {
        const recipientId = String(notification.recipient);
        const requesterId = String(notification.actor);
        const recipient = usersById.get(recipientId);
        const requester = usersById.get(requesterId);
        const status = recipient && requester
            ? resolveFriendStatus(
                relationFrom(recipient.friends, requesterId),
                relationFrom(requester.friends, recipientId),
                recipientId,
                requesterId
            )
            : null;
        if (status?.friendshipStatus !== "pending_in") staleIds.push(notification._id);
    }
    if (!staleIds.length) return new Set();
    await Notification.deleteMany({ _id: { $in: staleIds } });
    try {
        const namespace = getNotificationNamespace();
        for (const id of staleIds) {
            const notification = requestNotifications.find((item) => String(item._id) === String(id));
            if (notification) namespace.to(String(notification.recipient)).emit("notification:deleted", String(id));
        }
    } catch (error) {
        AppLogger.warn("Stale friend request notifications were removed but socket delivery failed.", {
            component: "notifications",
            error: error.message
        });
    }
    return new Set(staleIds.map(String));
}
export const NotificationService = {
    async resolveFriendBattleRequest(requestId, requesterId, type, reason) {
        const notification = await Notification.findOneAndUpdate(
            {
                actor: requesterId,
                type: "friend_battle_request",
                "payload.requestId": requestId
            },
            {
                $set: {
                    type,
                    "payload.terminalReason": reason
                }
            },
            { new: true }
        ).lean();
        if (notification) {
            try {
                getNotificationNamespace()
                    .to(String(notification.recipient))
                    .emit("notification:new", notification);
            } catch { /* socket delivery is best effort; MongoDB is the source of truth */ }
        }
        return notification;
    },
    async create({ recipient, actor = null, type, payload = {} }) {
        if (type === "friend_chat" && payload.senderId) {
            const enrichedPayload = await enrichChatPayload(payload);
            // 🚀 OPTIMIZATION: Use findOneAndUpdate with an aggregation pipeline to avoid 
            // document hydration, Mongoose validation, and hooks. 
            // This updates the notification atomically in the database and fixes a bug where 
            // rapid messages wouldn't bubble the notification to the top if it was already unseen.
            const updated = await Notification.findOneAndUpdate(
                {
                    recipient,
                    type,
                    "payload.senderId": String(payload.senderId)
                },
                [
                    {
                        $set: {
                            seen: false,
                            seenAt: null,
                            createdAt: new Date(), // Always bubble to top on new message
                            payload: {
                                $mergeObjects: ["$payload", enrichedPayload] // Merge directly in MongoDB
                            }
                        }
                    }
                ],
                { new: true, sort: { createdAt: -1 } }
            ).lean();
            if (updated) {
                try {
                    getNotificationNamespace()
                        .to(String(recipient))
                        .emit("notification:new", updated);
                } catch { /* best effort */ }
                return updated;
            }
            // If no existing notification was found, create a new one
            const _id = chatNotificationId(recipient, payload.senderId);
            let result;
            try {
                result = await Notification.updateOne(
                    { _id },
                    { $setOnInsert: { _id, recipient, actor, type, payload: enrichedPayload } },
                    { upsert: true }
                );
            } catch (error) {
                if (error?.code !== 11000) throw error;
            }
            const notification = await Notification.findById(_id).lean();
            if (!notification) throw new Error("Chat notification could not be persisted.");
            if (!result?.upsertedCount) return notification;
            await trimSeen(recipient);
            try {
                getNotificationNamespace().to(String(recipient)).emit("notification:new", notification);
            } catch { /* socket delivery is best effort; MongoDB is the source of truth */ }
            return notification;
        }
        // Non-chat notifications remain exactly the same
        const notification = await Notification.create({ recipient, actor, type, payload });
        await trimSeen(recipient);
        try {
            getNotificationNamespace().to(String(recipient)).emit("notification:new", notification.toObject());
        } catch { /* socket delivery is best effort; MongoDB is the source of truth */ }
        return notification;
    },
    async removeFriendRequest(recipient, actor) {
        const notifications = await Notification.find({
            recipient,
            actor,
            type: "friend_request"
        }).select("_id").lean();
        if (!notifications.length) return;
        await Notification.deleteMany({ _id: { $in: notifications.map(({ _id }) => _id) } });
        try {
            const namespace = getNotificationNamespace();
            for (const { _id } of notifications) {
                namespace.to(String(recipient)).emit("notification:deleted", String(_id));
            }
        } catch { /* socket delivery is best effort; MongoDB is the source of truth */ }
    },
    async list(recipient) {
        const items = await Notification.find({ recipient }).sort({ createdAt: -1 }).limit(100).lean();
        const chatSenders = new Set();
        const friendRequestActors = new Set();
        const deduplicated = items.filter((item) => {
            if (item.type === "friend_chat") {
                const senderId = String(item.payload?.senderId || item.actor || "");
                if (!senderId || chatSenders.has(senderId)) return false;
                chatSenders.add(senderId);
            } else if (item.type === "friend_request") {
                const actorId = String(item.actor || "");
                if (!actorId || friendRequestActors.has(actorId)) return false;
                friendRequestActors.add(actorId);
            }
            return true;
        });
        let staleFriendRequestIds = new Set();
        try {
            staleFriendRequestIds = await removeStaleFriendRequestNotifications(deduplicated);
        } catch (error) {
            AppLogger.error("Could not reconcile friend request notifications.", error, {
                component: "notifications",
                recipientId: String(recipient)
            });
        }
        // src/modules/notification/notification.service.js (Replace the return Promise.all block in list method)
        const battleRequestItems = deduplicated.filter(
            (item) => item.type === "friend_battle_request" && item.payload?.requestId
        );
        if (battleRequestItems.length > 0) {
            try {
                const pipeline = redis.pipeline();
                for (const item of battleRequestItems) {
                    pipeline.exists(`battle:friend-request:${item.payload.requestId}`);
                }
                const results = await pipeline.exec();
                if (!Array.isArray(results) || results.length !== battleRequestItems.length) {
                    throw new Error("Redis returned an incomplete friend battle expiry check.");
                }
                const bulkUpdates = [];
                for (let i = 0; i < battleRequestItems.length; i++) {
                    const item = battleRequestItems[i];
                    const [error, activeValue] = results[i] || [];
                    if (error) {
                        AppLogger.warn("Could not check a friend battle invitation expiry in Redis.", {
                            component: "notifications",
                            requestId: String(item.payload.requestId),
                            error: error.message
                        });
                        continue;
                    }
                    if (Number(activeValue) !== 1) {
                        bulkUpdates.push({
                            updateOne: {
                                filter: { _id: item._id },
                                update: {
                                    $set: {
                                        type: "friend_battle_abandoned",
                                        "payload.abandoned": true,
                                        "payload.terminalReason": "expired"
                                    }
                                }
                            }
                        });
                        item.type = "friend_battle_abandoned";
                        item.payload = { ...item.payload, abandoned: true, terminalReason: "expired" };
                    }
                }
                if (bulkUpdates.length) await Notification.bulkWrite(bulkUpdates);
            } catch (error) {
                AppLogger.warn("Friend battle invitations could not be checked; returning persisted notifications.", {
                    component: "notifications",
                    error: error.message
                });
            }
        }
        return deduplicated.filter((item) => !staleFriendRequestIds.has(String(item._id)));
    },
    async markSeen(recipient, ids = null) {
        const filter = { recipient };
        if (Array.isArray(ids) && ids.length) filter._id = { $in: ids };
        await Notification.updateMany(filter, { $set: { seen: true, seenAt: new Date() } });
        await trimSeen(recipient);
        return { marked: true };
    },
    async clearChat(recipient, otherUserId) {
        const notifications = await Notification.find({
            recipient,
            type: "friend_chat",
            "payload.senderId": String(otherUserId)
        }).select("_id").lean();
        if (!notifications.length) return;
        await Notification.deleteMany({ _id: { $in: notifications.map(({ _id }) => _id) } });
        try {
            const namespace = getNotificationNamespace();
            for (const { _id } of notifications) {
                namespace.to(String(recipient)).emit("notification:deleted", String(_id));
            }
        } catch { /* socket delivery is best effort; MongoDB is the source of truth */ }
    }
};
```

## File: src/modules/user/user.service.js
```javascript
import { User } from "../../models/user.model.js";
import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { NotificationService } from "../notification/notification.service.js";
import cloudinary from "../../config/cloudinary.js";
import { FRIEND_REQUEST_RESEND_COOLDOWN_MS } from "../../constants/user.constants.js";
import { BattleReport } from "../../models/battleReport.model.js";
import { relationFrom, resolveFriendStatus, uniqueFriendIds } from "./friendship.utils.js";
import { AppLogger } from "../../utils/logger.js";
// NEW: Badge Enrichment Imports
import { attachBadgesToUser, attachBadgesToUsers } from "../../utils/enrichBadges.js";
import { getUsersBadgeMap } from "../profile/badges/badge.redis.js";
const relation = (user, otherId) => relationFrom(user?.friends, otherId);
const replaceFriendRelation = async (ownerId, otherId, requestedBy, status, updatedAt, session) => {
    const ownerObjectId = new mongoose.Types.ObjectId(ownerId);
    const otherObjectId = new mongoose.Types.ObjectId(otherId);
    const requesterObjectId = new mongoose.Types.ObjectId(requestedBy);
    const otherIdString = String(otherObjectId);
    return User.updateOne(
        { _id: ownerObjectId },
        [{
            $set: {
                friends: {
                    $concatArrays: [
                        {
                            $filter: {
                                input: { $ifNull: ["$friends", []] },
                                as: "friend",
                                cond: {
                                    $ne: [
                                        {
                                            $convert: {
                                                input: "$$friend.user",
                                                to: "string",
                                                onError: "",
                                                onNull: ""
                                            }
                                        },
                                        otherIdString
                                    ]
                                }
                            }
                        },
                        [{ user: otherObjectId, status, requestedBy: requesterObjectId, updatedAt }]
                    ]
                }
            }
        }],
        { updatePipeline: true, session }
    );
};
const removeFriendRelation = async (ownerId, otherId, session) => {
    const ownerObjectId = new mongoose.Types.ObjectId(ownerId);
    const otherIdString = String(new mongoose.Types.ObjectId(otherId));
    return User.updateOne(
        { _id: ownerObjectId },
        [{
            $set: {
                friends: {
                    $filter: {
                        input: { $ifNull: ["$friends", []] },
                        as: "friend",
                        cond: {
                            $ne: [
                                {
                                    $convert: {
                                        input: "$$friend.user",
                                        to: "string",
                                        onError: "",
                                        onNull: ""
                                    }
                                },
                                otherIdString
                            ]
                        }
                    }
                }
            }
        }],
        { updatePipeline: true, session }
    );
};
const ensureUser = async (id) => {
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "User id is invalid.");
    const user = await User.findById(id).select("_id username usernameChangedAt email avatar profile friends");
    if (!user) throw new ApiError(404, "User not found.");
    return user;
};
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const validProfile = ({ institution, bio, gender, education_level, education_year, education_stream }, currentLevel = "HSC") => {
    if (education_level !== undefined && !["SSC", "HSC", "SCHOOL"].includes(education_level)) throw new ApiError(400, "Invalid education level.");
    if (education_stream !== undefined && !["SCIENCE", "ARTS", "COMMERCE"].includes(education_stream)) throw new ApiError(400, "Invalid education stream.");
    const year = education_year === undefined ? undefined : Number(education_year);
    const max = (education_level || currentLevel) === "SCHOOL" ? 8 : 2;
    if (year !== undefined && (!Number.isInteger(year) || year < 1 || year > max)) throw new ApiError(400, "Invalid education year.");
    return Object.fromEntries(Object.entries({ institution, bio, gender, education_level, education_year: year, education_stream })
        .filter(([, value]) => value !== undefined));
};
export const UserService = {
    async profile(userId) {
        if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, "User id is invalid.");
        const user = await User.findById(userId)
            .select("_id username usernameChangedAt email avatar profile role tier")
            .lean();
        if (!user) throw new ApiError(404, "User not found.");
        const [badgeMap, report] = await Promise.all([
            getUsersBadgeMap([userId]),
            BattleReport.findOne({ user_id: userId })
                .select("battle_points battle_count performance streak")
                .lean()
        ]);
        const answeredQuestions = Number(report?.performance?.answered_questions || 0);
        const correctAnswers = Number(report?.performance?.correct_answers || 0);
        return attachBadgesToUser({
            ...user,
            stats: {
                battle_points: Number(report?.battle_points || 0),
                battle_count: report?.battle_count || {},
                performance: {
                    answered_questions: answeredQuestions,
                    correct_answers: correctAnswers,
                    wrong_answers: Number(report?.performance?.wrong_answers || 0),
                    accuracy: answeredQuestions
                        ? Math.round((correctAnswers / answeredQuestions) * 10000) / 100
                        : 0
                },
                streak: report?.streak || {}
            }
        }, badgeMap);
    },
    async publicProfile(userId, viewerId = null) {
        if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, "User id is invalid.");
        const user = await User.findOne({ _id: userId, status: "ACTIVE" })
            .select("_id username avatar profile createdAt friends")
            .lean();
        if (!user) throw new ApiError(404, "User not found.");
        const { friends: targetFriends = [], ...publicUser } = user;
        const report = await BattleReport.findOne({ user_id: userId })
            .select("battle_points battle_count performance streak")
            .lean();
        let friendshipStatus = "self";
        let friendStatus = "none";
        let requestSentAt = null;
        if (viewerId && String(viewerId) !== String(userId)) {
            if (!mongoose.isValidObjectId(viewerId)) throw new ApiError(400, "User id is invalid.");
            // FIX: Use $elemMatch to fetch ONLY the specific friendship entry, saving massive RAM
            const viewerDoc = await User.findOne(
                { _id: viewerId, "friends.user": userId },
                { "friends.$": 1 }
            ).lean();
            const viewerEntry = viewerDoc?.friends?.[0] || null;
            const targetEntry = relationFrom(targetFriends, viewerId);
            ({ friendStatus, friendshipStatus, requestSentAt } = resolveFriendStatus(
                viewerEntry,
                targetEntry,
                viewerId,
                userId
            ));
        }
        const finalUser = {
            ...publicUser,
            friendshipStatus,
            friendStatus,
            requestSentAt,
            ...(report ? {
                stats: {
                    streak: Number(report.streak?.currentStreak || 0),
                    points: Number(report.battle_points || 0),
                    total_battles: Number(report.battle_count?.total || 0),
                    wins: Number(report.battle_count?.win || 0),
                    losses: Number(report.battle_count?.losses || 0),
                    accuracy: Number(report.performance?.accuracy || 0)
                }
            } : {})
        };
        const badgeMap = await getUsersBadgeMap([userId]);
        return attachBadgesToUser(finalUser, badgeMap);
    },
    async friends(userId) {
        const user = await ensureUser(userId);
        const ids = uniqueFriendIds(user.friends).filter((id) => mongoose.isValidObjectId(id));
        // FIX 1: Fetch profiles WITHOUT the heavy 'friends' array
        const profiles = await User.find({ _id: { $in: ids }, status: "ACTIVE" })
            .select("_id username avatar profile")
            .lean();
        const byId = new Map(profiles.map((item) => [String(item._id), item]));
        // FIX 2: Fetch ONLY the reverse friendship entries in a single lightweight query
        const reverseRelations = await User.find(
            { _id: { $in: ids }, "friends.user": userId },
            { _id: 1, "friends.$": 1 }
        ).lean();
        const reverseMap = new Map(reverseRelations.map(r => [String(r._id), r.friends?.[0] || null]));
        const friendsList = ids.filter((id) => byId.has(id)).map((otherId) => {
            const item = relation(user, otherId);
            const profile = byId.get(otherId) || null;
            // FIX 3: Use the lightweight reverse map instead of loading the whole array
            const otherEntry = reverseMap.get(otherId) || null;
            const status = resolveFriendStatus(item, otherEntry, userId, otherId);
            return {
                ...item.toObject(),
                _id: otherId,
                user: otherId,
                status: status.relationStatus === "accepted"
                    ? "accepted"
                    : status.relationStatus === "requested"
                        ? "requested"
                        : status.relationStatus === "rejected"
                            ? "rejected"
                            : item.status,
                requestedBy: status.friendshipStatus === "pending_out"
                    ? userId
                    : status.friendshipStatus === "pending_in"
                        ? otherId
                        : item.requestedBy,
                updatedAt: status.requestSentAt || item.updatedAt,
                profile: profile
                    ? { _id: profile._id, username: profile.username, avatar: profile.avatar, profile: profile.profile }
                    : null
            };
        });
        return attachBadgesToUsers(friendsList);
    },
    async search(userId, username) {
        if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, "User id is invalid.");
        if (typeof username !== "string" || !username.trim()) {
            throw new ApiError(400, "Username search text is required.");
        }
        const search = username.trim().toLowerCase();
        if (search.length > 50) throw new ApiError(400, "Username search text is too long.");
        // 1. Fetch searched users WITHOUT their heavy 'friends' arrays
        const users = await User.find({
            _id: { $ne: userId },
            status: "ACTIVE",
            username: { $regex: `^${escapeRegex(search)}` }
        })
            .select("_id username avatar profile") // ⚡ REMOVED 'friends' from projection
            .sort({ username: 1 })
            .limit(20)
            .lean();
        if (users.length === 0) return [];
        const searchedIds = users.map(u => u._id);
        const objectIdUserId = new mongoose.Types.ObjectId(userId);
        // 2. Fetch viewer's entries for these specific users using $filter (Zero bloat)
        // This filters the array INSIDE MongoDB, so Node.js only receives the max 20 relevant entries.
        const viewerRelations = await User.aggregate([
            { $match: { _id: objectIdUserId } },
            {
                $project: {
                    friends: {
                        $filter: {
                            input: { $ifNull: ["$friends", []] },
                            as: "f",
                            cond: { $in: ["$$f.user", searchedIds] }
                        }
                    }
                }
            }
        ]);
        const viewerFriendsFiltered = viewerRelations[0]?.friends || [];
        // 3. Fetch the reverse friendship entries using $ projection (1 per doc)
        const reverseRelations = await User.find(
            { _id: { $in: searchedIds }, "friends.user": userId },
            { _id: 1, "friends.$": 1 }
        ).lean();
        const reverseMap = new Map(
            reverseRelations.map(r => [String(r._id), r.friends?.[0] || null])
        );
        // 4. Map and resolve statuses in memory
        const searchResults = users.map((user) => {
            const viewerEntry = relationFrom(viewerFriendsFiltered, user._id);
            const targetEntry = reverseMap.get(String(user._id)) || null;
            const status = resolveFriendStatus(viewerEntry, targetEntry, userId, user._id);
            return {
                ...user,
                friendStatus: status.friendStatus,
                friendshipStatus: status.friendshipStatus,
                requestSentAt: status.requestSentAt
            };
        });
        return attachBadgesToUsers(searchResults);
    },
    async updateProfile(userId, input, avatar) {
        const user = await ensureUser(userId);
        const updates = validProfile(input, user.profile?.education_level);
        if (input.username !== undefined) {
            const username = String(input.username).trim();
            if (username.length < 3 || username.length > 50) throw new ApiError(400, "Username must contain between 3 and 50 characters.");
            const normalizedUsername = username.toLowerCase();
            const currentUsername = String(user.username || "").toLowerCase();
            if (normalizedUsername !== currentUsername) {
                if (user.usernameChangedAt) {
                    const nextChangeAt = new Date(user.usernameChangedAt);
                    nextChangeAt.setMonth(nextChangeAt.getMonth() + 1);
                    if (nextChangeAt > new Date()) {
                        throw new ApiError(429, "ইউজারনেম মাসে একবার পরিবর্তন করা যায়।");
                    }
                }
                const usernameTaken = await User.exists({ username: normalizedUsername, _id: { $ne: userId } });
                if (usernameTaken) throw new ApiError(409, "এই ইউজারনেমটি ইতোমধ্যে ব্যবহার করা হয়েছে।");
                user.set("username", normalizedUsername);
                user.set("usernameChangedAt", new Date());
            }
        }
        if (input.education_level && input.education_level !== user.profile?.education_level && input.education_year === undefined) {
            updates.education_year = 1;
        }
        const previousAvatar = avatar ? user.avatar?.publicId : null;
        if (avatar) user.set("avatar", avatar);
        for (const [key, value] of Object.entries(updates)) {
            if (key !== "avatar") user.set(`profile.${key}`, value);
        }
        try {
            await user.save();
        } catch (error) {
            if (error?.code === 11000 && error?.keyPattern?.username) {
                throw new ApiError(409, "এই ইউজারনেমটি ইতোমধ্যে ব্যবহার করা হয়েছে।");
            }
            throw error;
        }
        if (previousAvatar) await cloudinary.uploader.destroy(previousAvatar, { resource_type: "image" });
        return user;
    },
    async requestFriend(userId, targetId) {
        if (String(userId) === String(targetId)) throw new ApiError(400, "You cannot add yourself.");
        if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(targetId)) {
            throw new ApiError(400, "User id is invalid.");
        }
        const now = new Date();
        const session = await mongoose.startSession();
        let username;
        try {
            await session.withTransaction(async () => {
                const user = await User.findById(userId).select("_id username status friends").session(session);
                const target = await User.findById(targetId).select("_id status friends").session(session);
                if (!user || !target) throw new ApiError(404, "User not found.");
                if (user.status !== "ACTIVE" || target.status !== "ACTIVE") {
                    throw new ApiError(409, "Friend requests are available only between active accounts.");
                }
                const existing = relation(user, targetId);
                const reverse = relation(target, userId);
                const status = resolveFriendStatus(existing, reverse, userId, targetId);
                if (status.friendStatus === "friends") throw new ApiError(409, "You are already friends.");
                if (status.friendshipStatus === "pending_in") {
                    throw new ApiError(409, "They already sent you a friend request. Accept it from Notifications.");
                }
                if (status.friendshipStatus === "pending_out") {
                    const sentAt = new Date(status.requestSentAt || existing?.updatedAt || "").getTime();
                    const elapsed = Number.isFinite(sentAt) ? Date.now() - sentAt : 0;
                    if (elapsed < FRIEND_REQUEST_RESEND_COOLDOWN_MS) {
                        const hoursRemaining = Math.ceil((FRIEND_REQUEST_RESEND_COOLDOWN_MS - elapsed) / (60 * 60 * 1000));
                        throw new ApiError(429, `You can send a new request in ${hoursRemaining} hour(s).`);
                    }
                }
                const senderResult = await replaceFriendRelation(userId, target._id, user._id, "requested", now, session);
                const targetResult = await replaceFriendRelation(target._id, user._id, user._id, "requested", now, session);
                if (senderResult.matchedCount !== 1 || targetResult.matchedCount !== 1) {
                    throw new ApiError(404, "User not found.");
                }
                username = user.username;
            });
        } finally {
            await session.endSession();
        }
        let notificationCreated = false;
        try {
            await NotificationService.removeFriendRequest(targetId, userId);
        } catch (error) {
            AppLogger.error("Stale friend request notification cleanup failed.", error, {
                component: "friendship",
                requesterId: String(userId),
                targetId: String(targetId)
            });
        }
        try {
            await NotificationService.create({ recipient: targetId, actor: userId, type: "friend_request", payload: { username } });
            notificationCreated = true;
        } catch (error) {
            AppLogger.error("Friend request saved but notification delivery failed.", error, {
                component: "friendship",
                requesterId: String(userId),
                targetId: String(targetId)
            });
        }
        return { requested: true, notificationCreated };
    },
    async cancelFriendRequest(userId, targetId) {
        if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(targetId)) {
            throw new ApiError(400, "User id is invalid.");
        }
        if (String(userId) === String(targetId)) {
            throw new ApiError(400, "You cannot cancel your own request.");
        }
        const session = await mongoose.startSession();
        try {
            await session.withTransaction(async () => {
                const user = await User.findById(userId).select("_id friends").session(session);
                const target = await User.findById(targetId).select("_id friends").session(session);
                if (!user || !target) throw new ApiError(404, "User not found.");
                const existing = relation(user, targetId);
                const reverse = relation(target, userId);
                const status = resolveFriendStatus(existing, reverse, userId, targetId);
                if (status.friendStatus === "friends") {
                    throw new ApiError(409, "Cannot cancel an accepted friendship. Use unfriend instead.");
                }
                if (status.friendshipStatus !== "pending_out") {
                    throw new ApiError(403, "You can only cancel requests you sent.");
                }
                const senderResult = await removeFriendRelation(userId, targetId, session);
                const targetResult = await removeFriendRelation(targetId, userId, session);
                if (senderResult.matchedCount !== 1 || targetResult.matchedCount !== 1) {
                    throw new ApiError(404, "Friend request not found.");
                }
            });
        } finally {
            await session.endSession();
        }
        try {
            await NotificationService.removeFriendRequest(targetId, userId);
        } catch (error) {
            AppLogger.error("Friend request cancelled but notification cleanup failed.", error, {
                component: "friendship",
                requesterId: String(userId),
                targetId: String(targetId)
            });
        }
        return { cancelled: true };
    },
    async respondFriend(userId, requesterId, accept) {
        if (typeof accept !== "boolean") {
            throw new ApiError(400, "A boolean accept value is required.");
        }
        if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(requesterId)) {
            throw new ApiError(400, "User id is invalid.");
        }
        if (String(userId) === String(requesterId)) {
            throw new ApiError(400, "You cannot respond to your own friend request.");
        }
        const now = new Date();
        const session = await mongoose.startSession();
        let username;
        let status;
        let changed = false;
        try {
            await session.withTransaction(async () => {
                username = undefined;
                status = undefined;
                changed = false;
                const user = await User.findById(userId).select("_id username friends").session(session);
                const requester = await User.findById(requesterId).select("_id friends").session(session);
                if (!user || !requester) throw new ApiError(404, "Friend request not found.");
                const item = relation(user, requesterId);
                const reverse = relation(requester, userId);
                const currentStatus = resolveFriendStatus(item, reverse, userId, requesterId);
                if (currentStatus.friendshipStatus !== "pending_in") {
                    if (accept && currentStatus.friendshipStatus === "friends") {
                        status = "accepted";
                        return;
                    }
                    throw new ApiError(409, "This friend request is no longer pending. Refresh your requests.");
                }
                status = accept ? "accepted" : "rejected";
                const userResult = await replaceFriendRelation(userId, requesterId, requesterId, status, now, session);
                const requesterResult = await replaceFriendRelation(requesterId, userId, requesterId, status, now, session);
                if (userResult.matchedCount !== 1 || requesterResult.matchedCount !== 1) {
                    throw new ApiError(404, "Friend request not found.");
                }
                username = user.username;
                changed = true;
            });
        } finally {
            await session.endSession();
        }
        try {
            await NotificationService.removeFriendRequest(userId, requesterId);
        } catch (error) {
            AppLogger.error("Friend request response saved but notification cleanup failed.", error, {
                component: "friendship",
                recipientId: String(userId),
                requesterId: String(requesterId)
            });
        }
        if (changed) {
            try {
                await NotificationService.create({ recipient: requesterId, actor: userId, type: accept ? "friend_request_accepted" : "friend_request_rejected", payload: { username } });
            } catch (error) {
                AppLogger.error("Friend request response notification delivery failed.", error, {
                    component: "friendship",
                    recipientId: String(userId),
                    requesterId: String(requesterId)
                });
            }
        }
        if (accept) {
            try {
                const { ChatService } = await import("../chat/chat.service.js");
                await ChatService.setFriendshipStatus(userId, requesterId, true);
            } catch (error) {
                AppLogger.error("Friend request accepted but chat status synchronization failed.", error, {
                    component: "friendship",
                    userId: String(userId),
                    requesterId: String(requesterId)
                });
            }
        }
        return { status, unchanged: !changed };
    },
    async unfriend(userId, otherId) {
        if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(otherId)) {
            throw new ApiError(400, "User id is invalid.");
        }
        if (String(userId) === String(otherId)) throw new ApiError(400, "You cannot remove yourself.");
        const user = await ensureUser(userId);
        const other = await ensureUser(otherId);
        const existing = relation(user, otherId);
        const reverse = relation(other, userId);
        if (existing?.status !== "accepted" && reverse?.status !== "accepted") {
            throw new ApiError(409, "You are not friends with this user.");
        }
        const session = await mongoose.startSession();
        try {
            await session.withTransaction(async () => {
                const ownerResult = await removeFriendRelation(userId, otherId, session);
                const otherResult = await removeFriendRelation(otherId, userId, session);
                if (ownerResult.modifiedCount !== 1 && otherResult.modifiedCount !== 1) {
                    throw new ApiError(409, "Friendship changed. Please refresh and try again.");
                }
            });
        } finally {
            await session.endSession();
        }
        const { ChatService } = await import("../chat/chat.service.js");
        await ChatService.setFriendshipStatus(userId, otherId, false);
        return { friendStatus: "none" };
    },
    async isFriend(userId, otherId) {
        const [user, other] = await Promise.all([
            User.findById(userId).select("friends").lean(),
            User.findById(otherId).select("friends").lean()
        ]);
        return resolveFriendStatus(
            relation(user, otherId),
            relation(other, userId),
            userId,
            otherId
        ).friendStatus === "friends";
    }
};
```

## File: src/workers/handlers/battle/terminal.handler.js
```javascript
import mongoose from "mongoose";
import { redis } from "../../../config/redis.js";
import { mainQueue } from "../../../queues/main.queue.js";
import { AppLogger } from "../../../utils/logger.js";
import { BattleHistory } from "../../../models/battleHistory.model.js";
import { BattleReport } from "../../../models/battleReport.model.js";
import { compressBotReport } from "./bot-report.js";
import {
    BATTLE_BOT_POOL_KEY,
    BATTLE_EVENTS,
    BATTLE_FORFEIT,
    BATTLE_TTL_SECONDS,
    BATTLE_TIMEZONE
} from "../../../modules/battle/battle.constants.js";
import {
    BATTLE_KEYS,
    FINALIZE_BATTLE_CLEANUP_SCRIPT,
    FORFEIT_BATTLE_SCRIPT,
    redisCall
} from "../../../modules/battle/battle.redis.js";
import { calculateBattleResult } from "../../../modules/battle/battle.scoring.js";
import { scheduleBattleFinalization } from "../../../modules/battle/battle.jobs.js";
import { emitBattlePlayers } from "./socketEmitter.js";
import { calculateStreak } from "../../../utils/streak.js";
import { pruneOldBattlesForPlayers } from "../../../modules/battle/battle.retention.js";
const updateReport = async ({ userId, result, date, isBot }, session) => {
    let report = await BattleReport.findOne({ user_id: userId }).session(session);
    if (!report) report = new BattleReport({ user_id: userId });
    if (!report.battle_count) report.battle_count = {};
    for (const count of ["total", "draw", "losses", "win"]) {
        report.battle_count[count] = Number.isFinite(Number(report.battle_count[count]))
            ? Number(report.battle_count[count])
            : 0;
    }
    if (!report.streak) {
        report.streak = {
            currentStreak: 0,
            longest_streak: 0,
            lastMatchDate: null,
            timezone: BATTLE_TIMEZONE
        };
    }
    if (!report.performance) report.performance = {};
    for (const metric of [
        "answered_questions",
        "correct_answers",
        "wrong_answers",
        "timed_out_answers",
        "total_answer_time",
        "accuracy"
    ]) {
        if (!Number.isFinite(Number(report.performance[metric]))) report.performance[metric] = 0;
    }
    report.battle_count.total += 1;
    report.battle_count[result.outcome === "win"
        ? "win"
        : result.outcome === "draw" ? "draw" : "losses"] += 1;
    const currentPoints = Number.isFinite(Number(report.battle_points))
        ? Number(report.battle_points)
        : 0;
    report.battle_points = Math.max(
        0,
        Math.round((currentPoints + result.matchPoints - (result.forfeitPenalty || 0)) * 100) / 100
    );
    const performance = report.performance;
    performance.answered_questions += result.answeredQuestions;
    performance.correct_answers += result.correctAnswers;
    performance.wrong_answers += result.wrongAnswers - result.timedOutAnswers;
    performance.timed_out_answers += result.timedOutAnswers;
    performance.total_answer_time = Math.round(
        (performance.total_answer_time + result.answerTimeUsed) * 100
    ) / 100;
    performance.accuracy = performance.answered_questions
        ? Math.round((performance.correct_answers / performance.answered_questions) * 10000) / 100
        : 0;
    Object.assign(report.streak, calculateStreak(report.streak, date, BATTLE_TIMEZONE));
    if (isBot) compressBotReport(report);
    await report.save({ session });
    return report.battle_points;
};
const persistBattle = async (state) => {
    const finalizedAt = new Date();
    const forcedWinner = state.isForfeit
        ? state.players.find((userId) => userId !== state.forfeitedUserId)
        : null;
    const result = calculateBattleResult(state, forcedWinner);
    if (state.isFriendBattle && result.winner !== "DRAW") {
        const hasZeroScore = state.players.some((userId) => Number(state.scores[userId]) === 0);
        if (hasZeroScore && result.playerResults[result.winner]) {
            result.playerResults[result.winner].matchPoints = Math.round(result.playerResults[result.winner].matchPoints / 2);
        }
    }
    if (state.isForfeit && result.playerResults[state.forfeitedUserId]) {
        result.playerResults[state.forfeitedUserId].forfeitPenalty = BATTLE_FORFEIT.POINT_PENALTY;
    }
    const document = {
        battleId: state.battleId,
        subject_code: state.subject_code,
        chapter: state.chapter,
        questions: state.questions,
        players: state.players,
        scores: result.scores,
        players_answers: state.players_answers,
        winner: result.winner,
        players_answers_durations: state.players_answered_durations,
        player_results: result.playerResults,
        botuserid: state.botuserid,
        isBot: state.isBot,
        isForfeit: state.isForfeit,
        forfeitedUserId: state.forfeitedUserId,
        finalizedAt
    };
    const session = await mongoose.startSession();
    let inserted = false;
    const totalBattlePoints = Object.fromEntries(state.players.map((userId) => [userId, 0]));
    try {
        // 1. CRITICAL PATH: Keep the transaction short and fast
        await session.withTransaction(async () => {
            const existing = await BattleHistory.findOne({ battleId: state.battleId })
                .session(session)
                .select("_id");
            if (existing) return;
            await BattleHistory.create([document], { session });
            // FIX: Run report updates in parallel instead of sequentially.
            // This cuts the transaction time in half and prevents lock escalation.
            const updatedPoints = await Promise.all(state.players.map((userId) =>
                updateReport({
                    userId,
                    result: result.playerResults[userId],
                    date: finalizedAt,
                    isBot: state.isBot && userId === state.botuserid
                }, session)
            ));
            state.players.forEach((userId, index) => {
                totalBattlePoints[userId] = updatedPoints[index];
            });
            inserted = true;
        });
        // 2. FIX: Move pruning OUTSIDE the transaction to prevent timeouts and lock escalation
        if (inserted) {
            try {
                await pruneOldBattlesForPlayers(state.players);
            } catch (error) {
                AppLogger.error("Failed to prune old Battle Histories", error);
            }
        }
    } catch (error) {
        if (error?.code !== 11000) throw error;
        const existing = await BattleHistory.findOne({ battleId: state.battleId }).select("_id");
        if (!existing) throw error;
    } finally {
        await session.endSession();
    }
    if (!inserted) {
        const reports = await BattleReport.find({ user_id: { $in: state.players } })
            .select("user_id battle_points")
            .lean();
        reports.forEach((report) => {
            totalBattlePoints[String(report.user_id)] = Number(report.battle_points) || 0;
        });
    }
    return { result, inserted, totalBattlePoints };
};
const removePendingJob = async (jobId) => {
    const job = await mainQueue.getJob(jobId);
    if (!job) return;
    try {
        // 🚀 OPTIMIZATION: Removed the redundant `getState()` check.
        // BullMQ's `remove()` uses a Lua script that already validates state internally.
        await job.remove();
    } catch {
        // Job is likely active or already removed, which is expected during finalization.
    }
};
const cleanupBattleJobs = async (state) => {
    // 🚀 OPTIMIZATION: Early exit if there are no delayed/waiting jobs in the entire queue.
    // Since jobs have `removeOnComplete: true`, the queue is usually empty.
    // This reduces ~100 Redis round-trips to just 1 in the vast majority of cases.
    const counts = await mainQueue.getJobCounts('delayed', 'waiting');
    if (counts.delayed === 0 && counts.waiting === 0) return;
    const jobs = [];
    for (let index = 0; index < state.total_questions; index += 1) {
        jobs.push(
            removePendingJob(`battle-timeout-${state.battleId}-${index}`),
            removePendingJob(`battle-bot-answer-${state.battleId}-${index}`)
        );
    }
    for (let index = 0; index <= state.total_questions; index += 1) {
        jobs.push(removePendingJob(`battle-next-${state.battleId}-${index}`));
    }
    for (const userId of state.players) {
        jobs.push(removePendingJob(`battle-forfeit-${state.battleId}-${userId}`));
    }
    await Promise.all(jobs);
};
export const forfeitBattle = async ({
    battleId,
    forfeitedUserId,
    expectedSocketId,
    isVoluntary = false
} = {}) => {
    if (typeof battleId !== "string" || typeof forfeitedUserId !== "string") {
        throw new TypeError("Forfeit job payload is invalid.");
    }
    const result = await redisCall(
        FORFEIT_BATTLE_SCRIPT,
        [
            BATTLE_KEYS.payload(battleId),
            BATTLE_KEYS.socket(forfeitedUserId),
            BATTLE_KEYS.socketLock(forfeitedUserId),
            BATTLE_KEYS.forfeitCount(forfeitedUserId),
            BATTLE_KEYS.forfeitBlocked(forfeitedUserId)
        ],
        [
            forfeitedUserId,
            expectedSocketId || "",
            isVoluntary ? "1" : "0",
            String(BATTLE_TTL_SECONDS.BATTLE_STATE),
            String(BATTLE_FORFEIT.WINDOW_SECONDS),
            String(BATTLE_FORFEIT.LIMIT),
            String(BATTLE_FORFEIT.RESTRICTION_SECONDS)
        ]
    );
    if (["MISSING", "RECONNECTED", "NOT_PLAYER", "NOT_ACTIVE"].includes(result[0])) return;
    if (result[0] === "CORRUPT") throw new Error(`Battle ${battleId} state is corrupted.`);
    const state = result[0] === "OK"
        ? JSON.parse(result[1])
        : result[0] === "DONE"
            ? JSON.parse(await redis.get(BATTLE_KEYS.payload(battleId)) || "null")
            : null;
    if (!state || state.phase !== "finalizing") return;
    emitBattlePlayers(state, BATTLE_EVENTS.FORFEITING_BATTLE, {
        battleId,
        forfeitedUserId
    });
    await scheduleBattleFinalization(battleId);
};
export const finalizeBattle = async ({ battleId } = {}) => {
    if (typeof battleId !== "string") throw new TypeError("Finalization job payload is invalid.");
    const raw = await redis.get(BATTLE_KEYS.payload(battleId));
    if (!raw) return;
    let state;
    try {
        state = JSON.parse(raw);
    } catch (error) {
        AppLogger.error("Battle finalization found corrupt state", error, {
            component: "battle-finalization",
            battleId
        });
        throw error;
    }
    if (state.phase !== "finalizing" && state.phase !== "finalized") return;
    const { result, inserted, totalBattlePoints } = await persistBattle(state);
    await cleanupBattleJobs(state);
    const cleanup = await redisCall(
        FINALIZE_BATTLE_CLEANUP_SCRIPT,
        [
            BATTLE_KEYS.payload(battleId),
            ...state.players.map((userId) => BATTLE_KEYS.inBattle(userId)),
            ...state.players.map((userId) => BATTLE_KEYS.forfeitJob(userId)),
            BATTLE_BOT_POOL_KEY,
            BATTLE_KEYS.chat(battleId),
            BATTLE_KEYS.botChatState(battleId),
            BATTLE_KEYS.botChatPending(battleId),
            BATTLE_KEYS.botChatTurns(battleId)
        ],
        [
            battleId,
            String(BATTLE_TTL_SECONDS.BATTLE_STATE),
            `battle-forfeit-${battleId}-`
        ]
    );
    if (cleanup[0] !== "OK") {
        throw new Error(`Battle ${battleId} could not be cleaned after persistence.`);
    }
    if (state.isBot && state.botuserid) {
        emitBattlePlayers(state, BATTLE_EVENTS.DISPLAY_TYPING, {
            userId: state.botuserid,
            isTyping: false
        });
    }
    emitBattlePlayers(state, BATTLE_EVENTS.FINALIZE_BATTLE, {
        battleId,
        winner: result.winner,
        scores: result.scores,
        playerResults: result.playerResults,
        totalBattlePoints,
        isForfeit: state.isForfeit
    });
    AppLogger.info("Battle finalized and persisted", {
        component: "battle-finalization",
        battleId,
        inserted
    });
};
```

## File: app.js
```javascript
import "./src/config/env.js";
import crypto from "crypto";
import pinoHttp from "pino-http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import hpp from "hpp";
import mongoSanitize from "express-mongo-sanitize";
import cookieParser from "cookie-parser";
import { serverConfig } from "./src/config/env.js";
import { logger } from "./src/config/logger.js";
import { globalLimiter } from "./src/config/ratelimiter.js";
import { mainRouter } from "./src/routes/index.js";
import { globalErrorHandler } from "./src/middlewares/error.middleware.js";
import { ApiError } from "./src/utils/ApiError.js";
import { ApiResponse } from "./src/utils/ApiResponse.js";
import { shutdownState } from "./shutdownState.js";
import { contextMiddleware } from "./src/middlewares/context.middleware.js";
import "./src/config/passport.js";
const safeRequestUrl = (url) => String(url || "")
    .split("?")[0]
    .replace(/\/(reset-password|verify-email)\/[^/]+/g, "/\$1/[REDACTED]");
export const app = express();
// 1. FAST SECURITY HEADERS
app.set('trust proxy', 1);
app.use(helmet());
// 2. IDENTIFICATION LAYER & LOGGING
// app.use(
//     pinoHttp({
//         logger,
//         genReqId: (req) => req.headers["x-request-id"] || crypto.randomUUID(),
//         customLogLevel: (req, res, err) => {
//             if (res.statusCode >= 500 || err) return "error";
//             if (res.statusCode >= 400) return "warn";
//             return "info";
//         },
//         customSuccessMessage: (req, res, responseTime) => `HTTP ${req.method} ${safeRequestUrl(req.url)} completed with status ${res.statusCode} in ${responseTime}ms`,
//         customErrorMessage: (req, res, err) => `HTTP ${req.method} ${safeRequestUrl(req.url)} failed with status code ${res.statusCode}`,
//         serializers: {
//             req: (req) => ({ id: req.id, method: req.method, url: safeRequestUrl(req.url) }),
//             res: (res) => ({ statusCode: res.statusCode })
//         }
//     })
// );
app.use(contextMiddleware);
// 3. GLOBAL NETWORK & SHUTDOWN SENTINELS
app.use(cors({
    origin: (origin, callback) => {
        if (!origin || serverConfig.allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new ApiError(403, "Blocked by CORS policy security mechanisms."));
        }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Client-Platform"],
}));
app.use((req, res, next) => {
    if (!shutdownState.isShuttingDown) return next();
    return res
        .set("Connection", "close")
        .status(503)
        .json(new ApiResponse(503, {}, "Server is gracefully shutting down."));
});
// 4. GLOBAL RATE LIMITING
app.use("/api", globalLimiter);
// 5. DATA PARSING & SANITIZATION (Moved above routes)
app.use((req, res, next) => {
    if (req.query) {
        Object.defineProperty(req, "query", {
            value: { ...req.query },
            writable: true,
            configurable: true,
            enumerable: true,
        });
    }
    next();
});
app.use(express.json()); // Essential to parse incoming JSON payloads before routing
app.use(express.urlencoded({ extended: true, limit: "20kb" }));
app.use(cookieParser());
app.use(mongoSanitize());
app.use(hpp());
// 6. APPLICATION BUSINESS LOGIC
app.use("/api/v1", mainRouter);
// 7. FAIL-SAFE CATCH LAYER
app.use(globalErrorHandler);
```

## File: docker-compose.yml
```yaml
networks:
  app-net:
    driver: bridge
volumes:
  redis-data:
  prometheus-data:
  grafana-data:
  loki-data:
  api-node-modules:
  worker-node-modules:
services:
  # 1. Redis Service
  redis:
    image: redis:7.2-alpine
    container_name: dev-redis
    restart: always
    command: ["/bin/sh", "/usr/local/bin/seed-battle-bots.sh"]
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
      - ./redis/seed-battle-bots.sh:/usr/local/bin/seed-battle-bots.sh:ro
    networks:
      - app-net
    healthcheck:
      test: [ "CMD", "redis-cli", "ping" ]
      interval: 5s
      timeout: 3s
      retries: 5
  # 2. API Server
  api-server:
    build:
      context: .
      target: development
    container_name: api-server
    restart: always
    env_file:
      - .env
    command: ["node", "/app/docker/development-entrypoint.cjs", "node", "--watch", "--import", "./src/telemetry-preload.js", "server.js"]
    environment:
      PROCESS_TYPE: api_server
      OTEL_SERVICE_NAME: khelba-api
      OTEL_EXPORTER_OTLP_ENDPOINT: http://otel-collector:4318
      OTEL_NODE_EXPERIMENTAL_SDK_METRICS: "true"
    ports:
      - "3000:3000"
    volumes:
      - .:/app
      - api-node-modules:/app/node_modules
    networks:
      - app-net
    depends_on:
      redis:
        condition: service_healthy
      otel-collector:
        condition: service_started
  # 3. Dedicated Background Worker
  worker:
    build:
      context: .
      target: development
    container_name: background-worker
    restart: always
    stop_grace_period: 30s
    env_file:
      - .env
    command: ["node", "/app/docker/development-entrypoint.cjs", "node", "--watch", "--import", "./src/telemetry-preload.js", "src/workers/start.js"]
    environment:
      PROCESS_TYPE: job_worker
      OTEL_SERVICE_NAME: khelba-worker
      OTEL_EXPORTER_OTLP_ENDPOINT: http://otel-collector:4318
      OTEL_NODE_EXPERIMENTAL_SDK_METRICS: "true"
    volumes:
      - .:/app
      - worker-node-modules:/app/node_modules
    networks:
      - app-net
    depends_on:
      redis:
        condition: service_healthy
      otel-collector:
        condition: service_started
    deploy:
      replicas: 1
  # 4. Prometheus Service (Fixed for Production)
  prometheus:
    image: prom/prometheus:latest
    container_name: dev-prometheus
    restart: unless-stopped
    ports:
      - "9090:9090"
    volumes:
      - ./monitoring/prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - prometheus-data:/prometheus
    networks:
      - app-net
  # OpenTelemetry receives app logs and metrics over OTLP.
  otel-collector:
    image: otel/opentelemetry-collector-contrib:0.123.0
    container_name: dev-otel-collector
    restart: unless-stopped
    command: ["--config=/etc/otelcol-contrib/config.yml"]
    ports:
      - "127.0.0.1:4317:4317"
      - "127.0.0.1:4318:4318"
    volumes:
      - ./monitoring/otel-collector.yml:/etc/otelcol-contrib/config.yml:ro
    networks:
      - app-net
    depends_on:
      - loki
  # Local log storage; Grafana reads it through the provisioned Loki datasource.
  loki:
    image: grafana/loki:3.5.5
    container_name: dev-loki
    restart: unless-stopped
    command: ["-config.file=/etc/loki/config.yml"]
    volumes:
      - ./monitoring/loki.yml:/etc/loki/config.yml:ro
      - loki-data:/loki
    networks:
      - app-net
  # 5. Grafana Service (Fixed for Production)
  grafana:
    image: grafana/grafana:12.0.2
    container_name: dev-grafana
    restart: unless-stopped
    ports:
      - "3001:3000"  # Accessible on your PC at http://localhost:3001
    environment:
      GF_SECURITY_ADMIN_PASSWORD: ${GRAFANA_ADMIN_PASSWORD:-admin}
      GF_USERS_ALLOW_SIGN_UP: "false"
    volumes:
      - grafana-data:/var/lib/grafana
      - ./monitoring/grafana/provisioning:/etc/grafana/provisioning:ro
      - ./monitoring/grafana/dashboards:/var/lib/grafana/dashboards:ro
    networks:
      - app-net
    depends_on:
      - prometheus
```

## File: package.json
```json
{
  "name": "khelba",
  "version": "1.0.0",
  "description": "This is an mcq practice prototype system.",
  "license": "ISC",
  "author": "Sadat",
  "type": "module",
  "main": "server.js",
  "scripts": {
    "start": "node --import ./src/telemetry-preload.js server.js",
    "start:worker": "node --import ./src/telemetry-preload.js src/workers/start.js",
    "dev:api": "nodemon -L --exec \"node --import ./src/telemetry-preload.js\" server.js",
    "dev:worker": "nodemon -L --exec \"node --import ./src/telemetry-preload.js\" src/workers/start.js",
    "battle:test-client": "node dev/battle-client/server.js",
    "train:bot-chat": "node scripts/train-battle-chat-model.js",
    "migrate:chat-indexes": "node scripts/migrate-chat-indexes.js",
    "migrate:badges": "node scripts/migrate-badge-system.js",
    "test": "node --test"
  },
  "dependencies": {
    "@opentelemetry/api": "^1.9.1",
    "@opentelemetry/exporter-logs-otlp-http": "^0.223.0",
    "@opentelemetry/exporter-metrics-otlp-http": "^0.223.0",
    "@opentelemetry/instrumentation-http": "^0.223.0",
    "@opentelemetry/instrumentation-pino": "^0.69.0",
    "@opentelemetry/instrumentation-runtime-node": "^0.36.1",
    "@opentelemetry/sdk-logs": "^0.223.0",
    "@opentelemetry/sdk-metrics": "^2.12.0",
    "@opentelemetry/sdk-node": "^0.223.0",
    "@socket.io/redis-adapter": "^8.3.0",
    "@socket.io/redis-emitter": "^5.1.0",
    "bcryptjs": "^3.0.3",
    "bullmq": "^6.3.11",
    "cloudinary": "^2.11.0",
    "cookie-parser": "^1.4.7",
    "cors": "^2.8.6",
    "dotenv": "^17.4.2",
    "envalid": "^8.2.0",
    "express": "^5.2.1",
    "express-mongo-sanitize": "^2.2.0",
    "express-rate-limit": "^8.7.0",
    "helmet": "^8.3.0",
    "hpp": "^0.2.3",
    "ioredis": "^6.0.0",
    "jose": "^6.2.12",
    "mongoose": "^9.10.4",
    "multer": "^2.4.0",
    "natural": "^8.1.1",
    "node-cron": "^4.6.0",
    "nodemailer": "^10.0.14",
    "passport": "^0.7.0",
    "passport-google-oauth20": "^2.0.0",
    "pino": "^10.4.0",
    "pino-http": "^11.0.0",
    "rate-limit-redis": "^6.0.1",
    "socket.io": "^4.8.4",
    "zod": "^4.6.5"
  },
  "devDependencies": {
    "artillery": "^2.0.34",
    "nodemon": "^3.1.14",
    "socket.io-client": "^4.8.4"
  }
}
```

## File: server.js
```javascript
import { createServer } from "node:http";
import { redis, closeRedis } from "./src/config/redis.js";
// UPDATED: Import the specific connection functions for the Triple DB architecture
import { connectMainDB, connectMcqDB, connectCqDB, closeDB } from "./src/config/db.js";
import { AppLogger } from "./src/utils/logger.js";
import { mainQueue, closeMainQueue } from "./src/queues/main.queue.js";
import { createSocketServer } from "./src/socket/index.js";
import { shutdownState } from "./shutdownState.js";
import { serverConfig } from "./src/config/env.js";
import { waitForRedisReady } from "./src/utils/waitForRedisReady.js";
import { shutdownTelemetry } from "./src/observability.js";
import { initBadgeScheduler } from "./src/modules/profile/badges/badge.cron.js";
let server;
let socketRuntime;
const startServer = async () => {
    try {
        const mainDatabaseConnected = await connectMainDB();
        if (!mainDatabaseConnected || shutdownState.isShuttingDown) return;
        await Promise.all([connectMcqDB(), connectCqDB()]);
        if (shutdownState.isShuttingDown) return;
        AppLogger.info("Database connection supervision initialized", { component: "api-server-bootstrap" });
        await waitForRedisReady(redis);
        const pong = await redis.ping();
        AppLogger.info("Cache broker verification completed successfully", { pingResponse: pong, component: "api-server-bootstrap" });
        await mainQueue.waitUntilReady();
        AppLogger.info("Background queue connection verified successfully", { component: "api-server-bootstrap" });
        await initBadgeScheduler({ cronExpression: "5 0 * * *" });
        const { app } = await import("./app.js");
        server = createServer(app);
        socketRuntime = await createSocketServer(server);
        await new Promise((resolve, reject) => {
            server.once("error", reject);
            server.listen(serverConfig.port, "0.0.0.0", () => {
                server.removeListener("error", reject);
                AppLogger.info("HTTP and Socket.IO servers are listening", {
                    port: serverConfig.port,
                    env: serverConfig.env,
                    component: "api-server-bootstrap"
                });
                resolve();
            });
        });
    } catch (error) {
        AppLogger.fatal("Application infrastructure startup sequence rejected by node cluster", error, { component: "api-server-bootstrap" });
        await shutdownTelemetry().catch((telemetryError) => {
            AppLogger.error("OpenTelemetry shutdown failed", telemetryError, { component: "api-server-bootstrap" });
        });
        process.exit(1);
    }
};
let shuttingDown = false;
const shutdownServer = async (signal) => {
    if (shuttingDown) return;
    AppLogger.warn("Graceful termination signal intercepted. Evacuating API server traffic...", { signalCaught: signal, component: "api-server-bootstrap" });
    shuttingDown = true;
    shutdownState.isShuttingDown = true;
    const forceKillTimeout = setTimeout(() => {
        AppLogger.fatal("Graceful shutdown exceeded hard limit. Forcefully terminating Node process.", new Error("Graceful shutdown hard limit exceeded."), { component: "api-server-bootstrap" });
        process.exit(1);
    }, 10000);
    try {
        const closeHttpServer = () => new Promise((resolve, reject) => {
            if (!server?.listening) return resolve();
            server.close((error) => error ? reject(error) : resolve());
        });
        // src/server.js (Inside shutdownServer function)
        const shutdownTasks = [
            closeHttpServer(), // <--- ALWAYS close the HTTP server first
            socketRuntime ? socketRuntime.close() : Promise.resolve(),
            closeMainQueue(),
            closeDB(),
            closeRedis()
        ];
        const shutdownResults = await Promise.allSettled(shutdownTasks);
        const shutdownErrors = shutdownResults
            .filter((result) => result.status === "rejected")
            .map((result) => result.reason);
        if (shutdownErrors.length) {
            throw new AggregateError(shutdownErrors, "One or more services failed to close cleanly.");
        }
        clearTimeout(forceKillTimeout);
        AppLogger.info("HTTP, Socket.IO, database, cache, and queue connections closed cleanly.", { component: "api-server-bootstrap" });
        await shutdownTelemetry();
        process.exit(0);
    } catch (error) {
        AppLogger.fatal("Critical exception encountered during graceful termination processing sequence", error, { component: "api-server-bootstrap" });
        await shutdownTelemetry().catch((telemetryError) => {
            AppLogger.error("OpenTelemetry shutdown failed", telemetryError, { component: "api-server-bootstrap" });
        });
        process.exit(1);
    }
};
process.on("SIGINT", () => shutdownServer("SIGINT"));
process.on("SIGTERM", () => shutdownServer("SIGTERM"));
process.on("unhandledRejection", (reason, promise) => {
    AppLogger.fatal("Asynchronous promise loop threw an unhandled execution rejection", new Error("Unhandled Rejection."), { err: reason, rejectedPromise: promise });
    shutdownServer("UNHANDLED_REJECTION");
});
process.on("uncaughtException", (error) => {
    AppLogger.fatal("Runtime process loop intercepted an uncaught execution boundary exception", error, { component: "api-server-bootstrap" });
    shutdownServer("UNCAUGHT_EXCEPTION");
});
startServer();
```
