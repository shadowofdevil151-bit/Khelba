import { createHash } from "node:crypto";
import mongoose from "mongoose";
import { Notification } from "../../models/notification.model.js";
import { User } from "../../models/user.model.js";
import { getNotificationNamespace } from "../../socket/index.js";
import { redis } from "../../config/redis.js";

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
            const existing = await Notification.findOne({
                recipient,
                type,
                "payload.senderId": String(payload.senderId)
            }).sort({ createdAt: -1 });

            if (existing) {
                if (existing.seen || existing.seenAt) {
                    let senderName = payload.senderName;
                    let senderAvatar = payload.senderAvatar;
                    if (!senderName || senderAvatar === undefined) {
                        const sender = await User.findById(payload.senderId).select("username avatar").lean();
                        if (sender) {
                            senderName = senderName || sender.username || null;
                            senderAvatar = senderAvatar !== undefined ? senderAvatar : (sender.avatar?.url || null);
                        }
                    }
                    const enrichedPayload = { ...payload, senderName, senderAvatar };
                    existing.seen = false;
                    existing.seenAt = null;
                    existing.createdAt = new Date();   // bubble to top of list
                    existing.payload = { ...existing.payload, ...enrichedPayload };
                    await existing.save();
                    try {
                        getNotificationNamespace()
                            .to(String(recipient))
                            .emit("notification:new", existing.toObject());
                    } catch { /* best effort */ }
                }
                return existing;
            }

            const _id = chatNotificationId(recipient, payload.senderId);
            let result;
            try {
                result = await Notification.updateOne(
                    { _id },
                    { $setOnInsert: { _id, recipient, actor, type, payload: await enrichChatPayload(payload) } },
                    { upsert: true }
                );
            } catch (error) {
                if (error?.code !== 11000) throw error;
            }
            const notification = await Notification.findById(_id);
            if (!notification) throw new Error("Chat notification could not be persisted.");
            if (!result?.upsertedCount) return notification;
            await trimSeen(recipient);
            try {
                getNotificationNamespace().to(String(recipient)).emit("notification:new", notification.toObject());
            } catch { /* socket delivery is best effort; MongoDB is the source of truth */ }
            return notification;
        }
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
        const deduplicated = items.filter((item) => {
            if (item.type !== "friend_chat") return true;
            const senderId = String(item.payload?.senderId || item.actor || "");
            if (!senderId || chatSenders.has(senderId)) return false;
            chatSenders.add(senderId);
            return true;
        });
        // src/modules/notification/notification.service.js (Replace the return Promise.all block in list method)
        const battleRequestItems = deduplicated.filter(
            (item) => item.type === "friend_battle_request" && item.payload?.requestId
        );
        const otherItems = deduplicated.filter(
            (item) => !(item.type === "friend_battle_request" && item.payload?.requestId)
        );

        if (battleRequestItems.length > 0) {
            // 1. Batch Redis checks using Pipeline (1 network trip)
            const pipeline = redis.pipeline();
            for (const item of battleRequestItems) {
                pipeline.exists(`battle:friend-request:${item.payload.requestId}`);
            }
            const results = await pipeline.exec();

            // 2. Prepare bulk DB updates for expired requests
            const bulkUpdates = [];
            for (let i = 0; i < battleRequestItems.length; i++) {
                const item = battleRequestItems[i];
                const isActive = results[i][1] === 1;

                if (!isActive) {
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
                    // Mutate the item in memory for the response
                    item.type = "friend_battle_abandoned";
                    item.payload = { ...item.payload, abandoned: true, terminalReason: "expired" };
                }
            }

            // 3. Execute all DB updates in one batch
            if (bulkUpdates.length > 0) {
                await Notification.bulkWrite(bulkUpdates);
            }
        }

        return otherItems.concat(battleRequestItems);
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
