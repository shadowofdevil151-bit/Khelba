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
                    "payload.senderId": String(payload.senderId),
                    ...(payload.messageId
                        ? { "payload.messageId": { $ne: String(payload.messageId) } }
                        : {})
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
                { new: true, sort: { createdAt: -1 }, updatePipeline: true }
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
            if (!result?.upsertedCount) {
                if (!notification.seen) {
                    try {
                        getNotificationNamespace()
                            .to(String(recipient))
                            .emit("notification:new", notification);
                    } catch { /* best effort */ }
                }
                return notification;
            }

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
