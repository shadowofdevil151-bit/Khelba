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
