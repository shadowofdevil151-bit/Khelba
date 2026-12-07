import { Chat, Message } from "../../models/chat.model.js";
import mongoose from "mongoose";
import { UserService } from "../user/user.service.js";
import { User } from "../../models/user.model.js";
import { redis } from "../../config/redis.js";
import { ApiError } from "../../utils/ApiError.js";
import { NotificationService } from "../notification/notification.service.js";
import { CHAT_CONFIG } from "./chat.constants.js";
import { AppLogger } from "../../utils/logger.js";
import { normalizeChatMessage } from "./chatMessage.utils.js";

const pair = (a, b) => [String(a), String(b)].sort();
const chatKey = (a, b) => pair(a, b).join(":");
const rateKey = (a) => `chat:rate:${a}`;
const presenceKey = (userId, otherUserId) => `chat:active:${userId}:${otherUserId}`;

const cleanText = (text) => typeof text === "string" && text.trim().length > 0 && text.length <= CHAT_CONFIG.MAX_MESSAGE_LENGTH && !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text);

const validateUserId = (id) => {
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Chat user id is invalid.");
    return String(id);
};

const validateClientMessageId = (id) => {
    if (typeof id !== "string" || !/^[a-f\d]{24}$/i.test(id)) {
        throw new ApiError(400, "Chat message id is invalid.");
    }
    return id;
};

const normalizeMessages = (messages) => messages.map(normalizeChatMessage);

async function notifyChatRecipient(senderId, recipientId, message, text) {
    let recipientIsViewing = false;
    try {
        recipientIsViewing = await ChatService.isViewingConversation(recipientId, senderId);
    } catch (error) {
        AppLogger.warn("Could not check whether the recipient is viewing the chat.", {
            component: "chat-notification",
            senderId,
            recipientId,
            error: error.message
        });
    }

    if (recipientIsViewing) return;

    try {
        await NotificationService.create({
            recipient: recipientId,
            actor: senderId,
            type: "friend_chat",
            payload: {
                senderId,
                messageId: String(message._id),
                preview: text.slice(0, 120)
            }
        });
    } catch (error) {
        AppLogger.error("Chat message was saved but its notification could not be created.", error, {
            component: "chat-notification",
            senderId,
            recipientId,
            messageId: String(message._id)
        });
    }
}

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
                $or: [
                    { chatKey: key },
                    { participants: { $all: pair(userId, otherId), $size: 2 } }
                ]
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

        try {
            await NotificationService.clearChat(userId, otherId);
        } catch (error) {
            AppLogger.warn("Chat history loaded but chat notification cleanup failed.", {
                component: "chat-history",
                userId: String(userId),
                otherUserId: String(otherId),
                error: error.message
            });
        }
        return normalizeMessages(messages);
    },
    async send(senderId, recipientId, text, clientMessageId) {
        validateUserId(senderId);
        validateUserId(recipientId);
        if (!cleanText(text)) throw new ApiError(400, "Message must be 1 to 500 text or emoji characters.");
        if (!(await UserService.isFriend(senderId, recipientId))) throw new ApiError(403, "You can chat only with friends.");

        const participants = pair(senderId, recipientId);
        const key = chatKey(senderId, recipientId);
        const normalizedText = text.trim();
        const messageId = clientMessageId === undefined
            ? undefined
            : validateClientMessageId(clientMessageId);

        const existingMessage = async () => {
            if (!messageId) return null;
            const existing = await Message.findById(messageId).lean();
            if (!existing) return null;
            if (
                String(existing.sender) !== String(senderId)
                || existing.chatKey !== key
                || existing.text !== normalizedText
            ) {
                throw new ApiError(409, "Chat message id has already been used.");
            }
            return normalizeChatMessage(existing);
        };

        const existing = await existingMessage();
        if (existing) {
            await notifyChatRecipient(senderId, recipientId, existing, normalizedText);
            return existing;
        }

        const count = await redis.incr(rateKey(senderId));
        if (count === 1) await redis.expire(rateKey(senderId), CHAT_CONFIG.RATE_WINDOW_SECONDS);
        if (count > CHAT_CONFIG.RATE_LIMIT) throw new ApiError(429, "Chat rate limit reached.");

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
        let message;
        try {
            message = await Message.create({
                ...(messageId ? { _id: messageId } : {}),
                chatKey: key,
                sender: senderId,
                text: normalizedText
            });
        } catch (error) {
            if (error?.code !== 11000 || !messageId) throw error;
            const duplicate = await existingMessage();
            if (duplicate) {
                await notifyChatRecipient(senderId, recipientId, duplicate, normalizedText);
                return duplicate;
            }
            throw error;
        }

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

        await notifyChatRecipient(senderId, recipientId, message, normalizedText);

        return normalizeChatMessage(message, { text: normalizedText });
    },
    list(userId, otherId) {
        return this.snapshot(userId, otherId);
    },
};