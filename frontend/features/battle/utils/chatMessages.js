export function chatMessageKey(message) {
    return String(message?._id || `${message?.userId || ""}:${message?.createdAt || ""}:${message?.text || message?.message || ""}`);
}

export function uniqueChatMessages(messages) {
    const seen = new Set();
    return (Array.isArray(messages) ? messages : []).filter((message) => {
        const key = chatMessageKey(message);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}
