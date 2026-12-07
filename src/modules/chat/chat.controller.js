import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { ChatService } from "./chat.service.js";
import { createChatEvent } from "./chatMessage.utils.js";
import { AppLogger } from "../../utils/logger.js";
export const ChatController = {
    list: asyncHandler(async (req, res) => res.json(new ApiResponse(200, await ChatService.list(req.user._id, req.params.userId), "Chat loaded."))),
    send: asyncHandler(async (req, res) => {
        const senderId = String(req.user._id);
        const recipientId = String(req.params.userId);
        const message = await ChatService.send(senderId, recipientId, req.body?.text, req.body?.clientMessageId);

        try {
            const { getChatNamespace } = await import("../../socket/index.js");
            getChatNamespace()
                .to(senderId)
                .to(recipientId)
                .emit("chat:message", createChatEvent(senderId, message));
        } catch (error) {
            AppLogger.warn("Chat message was saved but realtime delivery failed.", {
                component: "chat-http",
                senderId,
                recipientId,
                error: error.message
            });
        }

        return res.status(201).json(new ApiResponse(201, message, "Message sent."));
    })
};
