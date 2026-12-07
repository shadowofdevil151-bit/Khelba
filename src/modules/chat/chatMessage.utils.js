export function normalizeChatMessage(message, fallback = {}) {
    const data = typeof message?.toObject === "function" ? message.toObject() : message;
    return {
        ...data,
        _id: String(data._id),
        sender: String(data.sender),
        text: typeof data.text === "string" && data.text.trim() ? data.text : fallback.text || "",
        createdAt: data.createdAt
    };
}

export function createChatEvent(conversationUserId, message) {
    const normalized = normalizeChatMessage(message);
    return {
        conversationUserId: String(conversationUserId),
        ...normalized,
        sender: normalized.sender
    };
}
