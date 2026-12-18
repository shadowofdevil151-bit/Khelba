"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, Bell, Check, MessageCircle, Send, User, UserPlus, Users } from "lucide-react";
import { api, authApi } from "@/lib/api";
import { connectSocket } from "@/lib/socket";
import { CACHE_TTL, cache, cacheKeys, invalidateChatCache } from "@/lib/cache";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import ChatMessageBubble from "./ChatMessageBubble";
import AcademicLevelIcon from "@/features/academic/components/AcademicLevelIcon";
import UserAvatar from "./UserAvatar";
import { mergeMessages, messageKey, normalizeMessage } from "../utils/messages";
import { notificationMeta } from "../utils/notifications";

function createClientMessageId() {
    const bytes = new Uint8Array(12);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function mergeMessagesIfChanged(current, incoming) {
    const merged = mergeMessages(current, incoming);
    if (
        current.length === merged.length
        && current.every((message, index) => {
            const next = merged[index];
            return messageKey(message) === messageKey(next)
                && message.sender === next.sender
                && message.text === next.text
                && message.createdAt === next.createdAt;
        })
    ) {
        return current;
    }
    return merged;
}

function mergeMessagesWithinLimit(current, incoming, limit) {
    const merged = mergeMessagesIfChanged(current, incoming);
    return merged.length > limit ? merged.slice(-limit) : merged;
}

export default function SocialRightPanel({
    tab,
    selectedChatUserId,
    selectedChatUser,
    selectedUser,
    onStartChat,
    onSelectUser,
    onFriendAction,
    onBack,
    onMarkAllSeen,
    notifications,
    onNotificationClick,
    mobileView,
    onFocusSearch
}) {
    return (
        <section className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-[#18191e] md:rounded-2xl md:border md:border-white/10 md:bg-[#14161b]">
            {mobileView === "detail" && !selectedChatUserId && !selectedUser && (
                <button
                    type="button"
                    onClick={onBack}
                    className="flex shrink-0 items-center gap-2 border-b border-white/10 px-4 py-3 text-sm text-zinc-300 md:hidden"
                >
                    <ArrowLeft aria-hidden="true" size={16} /> ফিরে যান
                </button>
            )}
            {selectedChatUserId ? (
                <ChatThread
                    key={selectedChatUserId}
                    userId={selectedChatUserId}
                    otherUser={selectedChatUser}
                    onBack={onBack}
                    onSelectUser={onSelectUser}
                />
            ) : selectedUser ? (
                <UserProfileCard
                    user={selectedUser}
                    onStartChat={onStartChat}
                    onFriendAction={onFriendAction}
                    onBack={onBack}
                />
            ) : tab === "notifications" ? (
                <NotificationsSummary
                    items={notifications}
                    onMarkAllSeen={onMarkAllSeen}
                    onNotificationClick={onNotificationClick}
                />
            ) : (
                <EmptyPanel tab={tab} onFocusSearch={onFocusSearch} />
            )}
        </section>
    );
}

function dateLabel(iso) {
    const date = new Date(iso);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const timestamp = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    if (timestamp === today) return "Today";
    if (timestamp === today - 86400000) return "Yesterday";
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function ChatThread({ userId, otherUser, onBack, onSelectUser }) {
    const { user, retryAuth } = useAuth();
    const { clearChatNotification } = useNotifications();
    const [socket, setSocket] = useState(null);
    const [connected, setConnected] = useState(false);
    const [hasConnected, setHasConnected] = useState(false);
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [friendshipActive, setFriendshipActive] = useState(null);
    const [typing, setTyping] = useState(false);
    const [error, setError] = useState("");
    const [maxLength, setMaxLength] = useState(500);
    const messagesRef = useRef(null);
    const inputRef = useRef(null);
    const endRef = useRef(null);
    const socketRef = useRef(null);
    const nearBottomRef = useRef(true);
    const [showScrollFab, setShowScrollFab] = useState(false);
    const initialScrollRef = useRef(false);
    const historyLoadedRef = useRef(false);
    const snapshotPendingRef = useRef(false);
    const snapshotFallbackTimerRef = useRef(null);
    const retryChatRef = useRef(null);
    const typingTimer = useRef(null);
    const outgoingTypingTimer = useRef(null);
    const outgoingTypingRef = useRef(false);
    const lastTypingSentAtRef = useRef(0);
    const mountedRef = useRef(true);
    const authorizationConfirmedRef = useRef(false);
    const historyLimitRef = useRef(100);
    const persistMessagesRef = useRef(null);

    const groups = useMemo(() => {
        const output = [];
        let currentLabel = null;
        for (const message of messages) {
            const label = dateLabel(message.createdAt);
            if (label !== currentLabel) {
                output.push({ type: "divider", label });
                currentLabel = label;
            }
            output.push({ type: "message", message });
        }
        return output;
    }, [messages]);

    useEffect(() => {
        if (!user) return;
        mountedRef.current = true;
        const chatSocket = connectSocket("/chat", { autoConnect: false });
        socketRef.current = chatSocket;
        setSocket(chatSocket);
        historyLoadedRef.current = false;
        authorizationConfirmedRef.current = false;
        let authRefreshPromise = null;
        let historyController;
        let historyRequest;
        historyLimitRef.current = 100;
        const chatCacheKey = cacheKeys.chatHistory(userId);
        const cachedMeta = cache.getWithMeta(chatCacheKey);
        const cachedMessages = Array.isArray(cachedMeta?.data) ? cachedMeta.data : null;
        if (cachedMessages) setMessages(cachedMessages.slice(-historyLimitRef.current));

        const persistMessages = (incoming) => {
            if (!authorizationConfirmedRef.current || !Array.isArray(incoming)) return;
            const current = cache.get(chatCacheKey) || [];
            const merged = mergeMessages(current, incoming);
            cache.set(
                chatCacheKey,
                merged.slice(-historyLimitRef.current),
                CACHE_TTL.CHAT_HISTORY,
                undefined,
                CACHE_TTL.CHAT_HISTORY * 6
            );
        };
        persistMessagesRef.current = persistMessages;
        const rejectFriendship = () => {
            authorizationConfirmedRef.current = false;
            invalidateChatCache(userId);
            setMessages([]);
            setFriendshipActive(false);
        };

        const clearSnapshotFallback = () => {
            clearTimeout(snapshotFallbackTimerRef.current);
            snapshotFallbackTimerRef.current = null;
        };

        const loadHistoryOverHttp = () => {
            if (historyRequest) return historyRequest;
            const controller = new AbortController();
            historyController = controller;

            historyRequest = (async () => {
                try {
                    const body = await api(`/chat/${encodeURIComponent(userId)}`, {
                        signal: controller.signal,
                        cache: "no-store"
                    });
                    if (!Array.isArray(body.data)) {
                        throw new Error("কথোপকথনের বার্তার তালিকাটি সঠিক নয়।");
                    }
                    if (!mountedRef.current || controller.signal.aborted) return;

                    authorizationConfirmedRef.current = true;
                    setMessages((current) => mergeMessagesWithinLimit(current, body.data, historyLimitRef.current));
                    persistMessages(body.data);
                    setFriendshipActive(true);
                    setError("");
                    clearChatNotification(userId);
                    historyLoadedRef.current = true;
                    snapshotPendingRef.current = false;
                    clearSnapshotFallback();
                } catch (requestError) {
                    if (!mountedRef.current || controller.signal.aborted) return;
                    if (requestError.status === 403) {
                        rejectFriendship();
                        historyLoadedRef.current = false;
                        setError("");
                    } else {
                        setError(requestError.message || "কথোপকথন লোড করা যায়নি।");
                    }
                } finally {
                    if (controller === historyController) {
                        historyController = null;
                        historyRequest = null;
                        if (mountedRef.current && !controller.signal.aborted) setLoading(false);
                    }
                }
            })();
            return historyRequest;
        };

        const openConversation = () => {
            setLoading(true);
            setError("");
            snapshotPendingRef.current = true;
            clearSnapshotFallback();
            snapshotFallbackTimerRef.current = setTimeout(() => {
                if (!snapshotPendingRef.current) return;
                snapshotPendingRef.current = false;
                loadHistoryOverHttp();
            }, 12000);
            chatSocket.timeout(10000).emit("chat:open", { userId }, (timeoutError, response) => {
                if (!mountedRef.current) return;
                if (!timeoutError && response?.success) {
                    authorizationConfirmedRef.current = true;
                    setFriendshipActive(true);
                    if (cachedMessages?.length) setLoading(false);
                    return;
                }
                if (response?.statusCode === 403) {
                    snapshotPendingRef.current = false;
                    clearSnapshotFallback();
                    rejectFriendship();
                    setError(response.message || "");
                    setLoading(false);
                    return;
                }
                snapshotPendingRef.current = false;
                clearSnapshotFallback();
                loadHistoryOverHttp();
            });
        };

        retryChatRef.current = () => {
            setLoading(true);
            setError("");
            if (chatSocket.connected) openConversation();
            else {
                loadHistoryOverHttp();
                chatSocket.connect();
            }
        };

        const onConnect = () => {
            setConnected(true);
            setHasConnected(true);
            openConversation();
        };

        const onDisconnect = () => {
            setConnected(false);
            clearTimeout(outgoingTypingTimer.current);
            outgoingTypingTimer.current = null;
            outgoingTypingRef.current = false;
            if (!historyLoadedRef.current) loadHistoryOverHttp();
        };

        const onConnectError = (connectError) => {
            setConnected(false);
            if (!historyLoadedRef.current) loadHistoryOverHttp();
            if (connectError?.data?.code !== "AUTHENTICATION_FAILED" || authRefreshPromise) return;

            authRefreshPromise = authApi.refresh()
                .then(() => {
                    if (mountedRef.current && socketRef.current === chatSocket && !chatSocket.connected) {
                        chatSocket.connect();
                    }
                })
                .catch((refreshError) => {
                    if (!mountedRef.current) return;
                    if (
                        refreshError.status
                        && refreshError.status < 500
                        && refreshError.status !== 429
                    ) {
                        void retryAuth();
                        return;
                    }
                    setError(refreshError.message || "চ্যাট সংযোগ পুনরুদ্ধার করা যায়নি।");
                })
                .finally(() => {
                    authRefreshPromise = null;
                });
        };

        const onConfig = (config) => {
            if (Number.isFinite(config?.maxMessageLength)) setMaxLength(config.maxMessageLength);
            if (Number.isFinite(config?.historyLimit) && config.historyLimit > 0) {
                historyLimitRef.current = config.historyLimit;
            }
        };

        const onSnapshot = (payload) => {
            if (String(payload.userId) !== String(userId)) return;
            snapshotPendingRef.current = false;
            clearSnapshotFallback();
            authorizationConfirmedRef.current = true;
            setMessages((current) => mergeMessagesWithinLimit(current, payload.messages, historyLimitRef.current));
            persistMessages(payload.messages);
            setFriendshipActive(true);
            setLoading(false);
            setError("");
            historyLoadedRef.current = true;
            clearChatNotification(userId);
        };

        // ✅ BULLETPROOF MESSAGE HANDLER
        const onMessage = (message) => {
            const normalized = normalizeMessage(message);

            // Defensive: extract sender ID with multiple fallbacks
            const senderId = normalized.sender || normalized.senderId || normalized.from || normalized.actor;

            // If we can't determine the sender, skip (defensive)
            if (!senderId) {
                console.warn("Chat message received without sender ID:", message);
                return;
            }

            const senderStr = String(senderId);
            const otherUserStr = String(userId);
            const selfStr = String(user?._id);

            // Only process messages that belong to this conversation
            const isFromOtherUser = senderStr === otherUserStr;
            const eventConversationId = String(normalized.conversationUserId || "");
            const eventChatParticipants = String(normalized.chatKey || "").split(":");
            const isFromSelf = senderStr === selfStr && (
                eventConversationId === otherUserStr
                || (eventChatParticipants.includes(selfStr) && eventChatParticipants.includes(otherUserStr))
            );

            if (!isFromOtherUser && !isFromSelf) {
                // Message belongs to a different conversation
                return;
            }

            // Update UI immediately
            setMessages((current) => mergeMessagesWithinLimit(current, [normalized], historyLimitRef.current));
            persistMessages([normalized]);

            // Clear notification if it's from the other user
            if (isFromOtherUser) {
                clearChatNotification(userId);
            }
        };

        const onTyping = (payload) => {
            if (String(payload.userId) !== String(userId)) return;
            setTyping(payload.isTyping === true);
            clearTimeout(typingTimer.current);
            if (payload.isTyping) typingTimer.current = setTimeout(() => setTyping(false), 2500);
        };

        const onFriendshipStatus = (payload) => {
            if (String(payload?.userId) !== String(userId)) return;
            if (payload.isFriend !== true) {
                rejectFriendship();
                setLoading(false);
                setError("");
                return;
            }
            authorizationConfirmedRef.current = true;
            setFriendshipActive(true);
            openConversation();
        };

        const onError = (payload) => {
            if (payload?.statusCode === 403) {
                snapshotPendingRef.current = false;
                clearSnapshotFallback();
                rejectFriendship();
            } else if (snapshotPendingRef.current) {
                snapshotPendingRef.current = false;
                clearSnapshotFallback();
                loadHistoryOverHttp();
                return;
            }
            setError(payload?.message || "চ্যাটের অনুরোধটি সম্পন্ন করা যায়নি।");
            setSending(false);
            setLoading(false);
        };

        chatSocket.on("connect", onConnect);
        chatSocket.on("disconnect", onDisconnect);
        chatSocket.on("connect_error", onConnectError);
        chatSocket.on("chat:config", onConfig);
        chatSocket.on("chat:snapshot", onSnapshot);
        chatSocket.on("chat:message", onMessage);
        chatSocket.on("chat:typing", onTyping);
        chatSocket.on("chat:friendship-status", onFriendshipStatus);
        chatSocket.on("chat:error", onError);
        chatSocket.connect();
        const presenceInterval = setInterval(() => {
            if (chatSocket.connected) chatSocket.emit("chat:presence", { userId });
        }, 60000);

        return () => {
            mountedRef.current = false;
            retryChatRef.current = null;
            if (persistMessagesRef.current === persistMessages) persistMessagesRef.current = null;
            snapshotPendingRef.current = false;
            authorizationConfirmedRef.current = false;
            clearSnapshotFallback();
            clearInterval(presenceInterval);
            historyController?.abort();
            if (outgoingTypingRef.current && chatSocket.connected) {
                chatSocket.emit("chat:typing", { recipientId: userId, isTyping: false });
            }
            outgoingTypingRef.current = false;
            clearTimeout(outgoingTypingTimer.current);
            chatSocket.emit("chat:close", { userId });
            clearTimeout(typingTimer.current);
            chatSocket.off("connect", onConnect);
            chatSocket.off("disconnect", onDisconnect);
            chatSocket.off("connect_error", onConnectError);
            chatSocket.off("chat:config", onConfig);
            chatSocket.off("chat:snapshot", onSnapshot);
            chatSocket.off("chat:message", onMessage);
            chatSocket.off("chat:typing", onTyping);
            chatSocket.off("chat:friendship-status", onFriendshipStatus);
            chatSocket.off("chat:error", onError);
            chatSocket.disconnect();
            if (socketRef.current === chatSocket) socketRef.current = null;
        };
    }, [clearChatNotification, retryAuth, userId, user?._id]);

    const stopTyping = () => {
        clearTimeout(outgoingTypingTimer.current);
        outgoingTypingTimer.current = null;
        if (outgoingTypingRef.current && socketRef.current?.connected) {
            socketRef.current.emit("chat:typing", { recipientId: userId, isTyping: false });
        }
        outgoingTypingRef.current = false;
    };

    const updateTyping = (isTyping) => {
        if (!isTyping) {
            stopTyping();
            return;
        }

        const currentSocket = socketRef.current;
        if (!currentSocket?.connected) {
            clearTimeout(outgoingTypingTimer.current);
            outgoingTypingTimer.current = null;
            outgoingTypingRef.current = false;
            return;
        }
        const now = Date.now();
        if (!outgoingTypingRef.current || now - lastTypingSentAtRef.current >= 1500) {
            currentSocket.emit("chat:typing", { recipientId: userId, isTyping: true });
            lastTypingSentAtRef.current = now;
        }
        outgoingTypingRef.current = true;
        clearTimeout(outgoingTypingTimer.current);
        outgoingTypingTimer.current = setTimeout(stopTyping, 2200);
    };

    const scrollToBottom = (behavior = "smooth") => {
        const container = messagesRef.current;
        if (container) {
            container.scrollTo({ top: container.scrollHeight, behavior });
        }
        nearBottomRef.current = true;
        setShowScrollFab(false);
    };

    const handleScroll = () => {
        const container = messagesRef.current;
        if (!container) return;
        const distance = container.scrollHeight - container.scrollTop - container.clientHeight;
        nearBottomRef.current = distance <= 200;
        setShowScrollFab(distance > 400);
    };

    useLayoutEffect(() => {
        if (!messages.length || friendshipActive !== true) return;
        if (!initialScrollRef.current) {
            initialScrollRef.current = true;
            scrollToBottom("auto");
        } else if (nearBottomRef.current) {
            scrollToBottom();
        }
    }, [messages, friendshipActive]);

    const send = () => {
        const message = text.trim();
        if (!message || sending || !friendshipActive) return;
        stopTyping();
        const keepInputFocused = document.activeElement === inputRef.current;
        const clientMessageId = createClientMessageId();
        const optimisticMessage = {
            _id: clientMessageId,
            sender: String(user?._id || ""),
            text: message,
            createdAt: new Date().toISOString()
        };
        setMessages((current) => mergeMessages(current, [optimisticMessage]));
        setText("");
        setSending(true);

        const sendOverHttp = async () => {
            const body = await api(`/chat/${encodeURIComponent(userId)}`, {
                method: "POST",
                body: JSON.stringify({ text: message, clientMessageId })
            });
            return body.data;
        };

        const sendOverSocket = () =>
            new Promise((resolve, reject) => {
                socket.timeout(10000).emit(
                    "chat:send",
                    { recipientId: userId, text: message, clientMessageId },
                    (timeoutError, response) => {
                        if (timeoutError) {
                            const error = new Error("Chat socket acknowledgement timed out.");
                            error.name = "SocketAckTimeoutError";
                            reject(error);
                        } else if (!response?.success) {
                            reject(new Error(response?.message || "বার্তা পাঠানো যায়নি।"));
                        } else {
                            resolve(response.message);
                        }
                    }
                );
            });

        (async () => {
            try {
                let sentMessage;
                if (socket?.connected) {
                    try {
                        sentMessage = await sendOverSocket();
                    } catch (sendError) {
                        if (sendError.name !== "SocketAckTimeoutError") throw sendError;
                        sentMessage = await sendOverHttp();
                    }
                } else {
                    sentMessage = await sendOverHttp();
                }
                const normalized = normalizeMessage(sentMessage, {
                    _id: clientMessageId,
                    text: message,
                    sender: user?._id,
                    createdAt: new Date().toISOString()
                });
                setMessages((current) =>
                    mergeMessagesWithinLimit(
                        current.filter((item) => item._id !== clientMessageId),
                        [normalized],
                        historyLimitRef.current
                    )
                );
                persistMessagesRef.current?.([normalized]);
                if (keepInputFocused) requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
            } catch (sendError) {
                setMessages((current) => current.filter((item) => item._id !== clientMessageId));
                setText((current) => current || message);
                setError(sendError?.message || "বার্তা পাঠানো যায়নি।");
            } finally {
                setSending(false);
            }
        })();
    };

    return (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {hasConnected && !connected && (
                <div className="flex shrink-0 items-center gap-2 border-b border-amber-500/25 bg-amber-500/10 px-4 py-1.5 text-xs text-amber-200">
                    <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400 motion-reduce:animate-none"
                    />
                    Reconnecting…
                </div>
            )}
            <div className="flex shrink-0 items-center gap-2 border-b border-white/10 bg-[#202020]/95 px-3 py-2 backdrop-blur-xl md:gap-3 md:bg-transparent md:px-5 md:py-4 md:backdrop-blur-none">
                <button
                    type="button"
                    onClick={onBack}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.06] text-paper/85 md:hidden"
                    aria-label="ফিরে যান"
                >
                    <ArrowLeft aria-hidden="true" size={18} />
                </button>
                {otherUser ? (
                    <button
                        type="button"
                        onClick={() => onSelectUser(otherUser)}
                        className="rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
                    >
                        <UserAvatar user={otherUser} size="sm" />
                    </button>
                ) : (
                    <UserAvatar user={{ _id: userId, username: "ব্যবহারকারী" }} size="sm" />
                )}
                <div className="min-w-0 flex-1 md:flex-none">
                    {otherUser ? (
                        <button
                            type="button"
                            onClick={() => onSelectUser(otherUser)}
                            className="block max-w-[165px] truncate text-left font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 md:max-w-none"
                        >
                            <span className="inline-flex items-center gap-1.5">
                                <AcademicLevelIcon user={otherUser} />
                                {otherUser.username || "শিক্ষার্থী"}
                            </span>
                        </button>
                    ) : (
                        <div className="font-semibold text-white">কথোপকথন</div>
                    )}
                    <div className="mt-0.5 md:hidden">
                        <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${friendshipActive === true
                                ? "bg-emerald-500/15 text-emerald-300"
                                : friendshipActive === false
                                    ? "bg-zinc-500/15 text-zinc-400"
                                    : "bg-white/[.06] text-zinc-400"
                                }`}
                        >
                            {friendshipActive === true ? "বন্ধু" : friendshipActive === false ? "বন্ধু নন" : "যাচাই হচ্ছে…"}
                        </span>
                    </div>
                    <div
                        className={`hidden text-xs md:block ${connected ? "text-emerald-300" : "text-zinc-500"}`}
                    >
                        {connected ? "সংযুক্ত" : "পুনরায় সংযোগ হচ্ছে"}
                    </div>
                </div>
                {otherUser && (
                    <button
                        type="button"
                        onClick={() => onSelectUser(otherUser)}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.05] text-paper/80 md:hidden"
                        aria-label="প্রোফাইল দেখুন"
                    >
                        <User aria-hidden="true" size={18} />
                    </button>
                )}
            </div>
            {error && (
                <div className="mx-4 mt-4 rounded-xl border border-rose-400/25 bg-rose-400/10 p-3 text-sm text-rose-200">
                    {error}
                </div>
            )}
            <div className="relative min-h-0 flex-1">
                <div
                    ref={messagesRef}
                    onScroll={handleScroll}
                    className="chat-scroll h-full min-h-0 overflow-y-auto overscroll-contain px-3 py-3 md:p-4"
                >
                    {messages.length > 0 && friendshipActive === true ? (
                        groups.map((item, index) =>
                            item.type === "divider" ? (
                                <div key={`divider-${item.label}`} className="my-3 text-center">
                                    <span className="rounded-full border border-white/10 bg-white/[.03] px-3 py-1 text-[11px] font-medium text-zinc-400">
                                        {item.label}
                                    </span>
                                </div>
                            ) : (
                                <div
                                    key={messageKey(item.message)}
                                    ref={index === groups.length - 1 ? endRef : undefined}
                                    className="mb-2.5 md:mb-3"
                                >
                                    <ChatMessageBubble
                                        message={item.message}
                                        own={String(item.message.sender) === String(user?._id)}
                                    />
                                </div>
                            )
                        )
                    ) : loading ? (
                        <div className="grid h-full place-items-center text-sm text-zinc-500">
                            কথোপকথন লোড হচ্ছে…
                        </div>
                    ) : friendshipActive === null ? (
                        <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                            <MessageCircle aria-hidden="true" size={40} className="text-zinc-500" />
                            <div className="mt-3 text-sm text-zinc-400">{error || "বন্ধুত্ব যাচাই হচ্ছে…"}</div>
                            {error && (
                                <button
                                    type="button"
                                    onClick={() => retryChatRef.current?.()}
                                    className="mt-3 text-sm text-sky-300 underline"
                                >
                                    আবার চেষ্টা করুন
                                </button>
                            )}
                        </div>
                    ) : !friendshipActive ? (
                        <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                            <MessageCircle aria-hidden="true" size={44} className="text-zinc-500" />
                            <div className="mt-4 text-lg font-semibold text-white">কথোপকথন বন্ধ</div>
                            <div className="mt-2 text-sm text-zinc-400">
                                আবার বন্ধু হলে পুরোনো কথোপকথন দেখা যাবে।
                            </div>
                        </div>
                    ) : (
                        <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                            <MessageCircle aria-hidden="true" size={44} className="text-sky-300/70" />
                            <div className="mt-4 text-lg font-semibold text-white">Say salam to start 👋</div>
                            <div className="mt-2 text-sm text-zinc-400">প্রথম মেসেজ পাঠিয়ে কথা শুরু করুন।</div>
                        </div>
                    )}
                </div>
                {showScrollFab && (
                    <button
                        type="button"
                        onClick={() => scrollToBottom()}
                        className="absolute bottom-4 right-4 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-[#1f232c] text-white shadow-lg transition hover:bg-[#2a2f3a] motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                        aria-label="Scroll to latest"
                    >
                        <ArrowDown aria-hidden="true" size={16} />
                    </button>
                )}
            </div>
            <div className="shrink-0 border-t border-white/[0.08] bg-[#1a1b20] px-3 pt-2 pb-[calc(0.625rem+env(safe-area-inset-bottom))] md:border-white/10 md:bg-transparent md:p-3">
                {friendshipActive === false && (
                    <div className="mb-2 rounded-lg bg-zinc-500/10 px-3 py-2 text-xs text-zinc-400">
                        বন্ধুত্ব না থাকায় বার্তা পাঠানো বন্ধ। আবার বন্ধু হলে কথোপকথন চালিয়ে যেতে পারবেন।
                    </div>
                )}
                <div className="mb-2 flex items-center justify-between gap-2 text-[10px] text-zinc-500 md:h-4 md:text-xs">
                    <span className="truncate">
                        {typing ? "বন্ধু লিখছেন…" : `সর্বোচ্চ ${formatBanglaNumber(maxLength)} অক্ষর`}
                    </span>
                    {text.length > 400 && (
                        <span className="bangla-digits shrink-0">
                            {formatBanglaNumber(text.length)} / {formatBanglaNumber(maxLength)}
                        </span>
                    )}
                </div>
                <div className="flex items-end gap-2 md:rounded-xl md:border md:border-white/10 md:bg-[#191c23] md:p-2 md:focus-within:border-cyan-500/50">
                    <textarea
                        ref={inputRef}
                        disabled={friendshipActive !== true}
                        className="min-h-11 max-h-28 flex-1 resize-none rounded-2xl border border-white/10 bg-[#252730] px-3.5 py-2.5 text-base text-white outline-none placeholder:text-paper/40 focus:border-sky-400/50 disabled:cursor-not-allowed disabled:opacity-50 md:min-h-10 md:max-h-24 md:rounded-none md:border-0 md:bg-transparent md:px-2 md:py-2 md:text-sm md:placeholder:text-zinc-600"
                        maxLength={maxLength}
                        value={text}
                        onChange={(event) => {
                            setText(event.target.value);
                            updateTyping(Boolean(event.target.value.trim()));
                        }}
                        onBlur={stopTyping}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" && !event.shiftKey) {
                                event.preventDefault();
                                send();
                            }
                        }}
                        placeholder={
                            friendshipActive === true
                                ? "বার্তা লিখুন…"
                                : friendshipActive === false
                                    ? "বার্তা পাঠাতে আবার বন্ধু হতে হবে"
                                    : "চ্যাট লোড হচ্ছে…"
                        }
                    />
                    <button
                        type="button"
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={send}
                        disabled={!text.trim() || sending || !friendshipActive}
                        className="social-btn-primary h-11 w-11 shrink-0 px-0 py-0 md:h-9 md:w-9"
                        aria-label="বার্তা পাঠান"
                    >
                        <Send aria-hidden="true" size={16} />
                    </button>
                </div>
            </div>
        </div>
    );
}

function UserProfileCard({ user, onStartChat, onFriendAction, onBack }) {
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);
    const name = user?.username || user?.profile?.username || "শিক্ষার্থী";
    const statuses = [user?.friendStatus, user?.friendshipStatus, user?.status];
    const friendStatus = statuses.some((status) => status === "friends" || status === "accepted")
        ? "friends"
        : user?.friendStatus === "pending_sent" || user?.friendshipStatus === "pending_out"
            ? "pending_sent"
            : user?.friendStatus === "pending_received" || user?.friendshipStatus === "pending_in"
                ? "pending_received"
                : "none";
    const runFriendAction = async (status) => {
        setError("");
        setPending(true);
        try {
            const successful = await onFriendAction?.(user, status);
            if (!successful) setError("বন্ধুত্বের অনুরোধটি সম্পন্ন করা যায়নি।");
        } finally {
            setPending(false);
        }
    };
    return (
        <div className="relative flex flex-1 flex-col items-center justify-start overflow-y-auto p-6 pt-16 text-center md:justify-center md:rounded-2xl md:border md:border-white/10 md:bg-[#191c23] md:p-8 md:pt-8">
            <button
                type="button"
                onClick={onBack}
                className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-paper/85 md:hidden"
            >
                <ArrowLeft aria-hidden="true" size={14} /> ফিরে যান
            </button>
            <UserAvatar user={user} size="xl" className="rounded-3xl" />
            <h2 className="mt-5 max-w-[215px] truncate text-lg font-extrabold text-white md:max-w-none md:text-2xl md:font-semibold">
                @{name}
            </h2>
            <span className="mt-2 rounded-full bg-white/5 px-3 py-1 text-xs text-zinc-400">
                {user?.profile?.education_stream || "শিক্ষার্থী"}
            </span>
            {error && <p className="mt-4 text-sm text-rose-300">{error}</p>}
            <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5 md:max-w-none md:flex-row md:flex-wrap md:gap-2">
                {friendStatus === "friends" && (
                    <button
                        type="button"
                        onClick={() => onStartChat(user._id, user)}
                        className="social-btn-primary min-h-11 w-full md:min-h-0 md:w-auto"
                    >
                        Message
                    </button>
                )}
                {friendStatus === "none" && (
                    <button
                        type="button"
                        disabled={pending}
                        onClick={() => runFriendAction("none")}
                        className="social-btn-primary min-h-11 w-full disabled:cursor-wait disabled:opacity-60 md:min-h-0 md:w-auto"
                    >
                        {pending ? "অনুরোধ পাঠানো হচ্ছে…" : "বন্ধু যোগ করুন"}
                    </button>
                )}
                {friendStatus === "pending_sent" && (
                    <button
                        type="button"
                        disabled
                        className="social-btn-ghost min-h-11 w-full cursor-not-allowed opacity-60 md:min-h-0 md:w-auto"
                    >
                        অনুরোধ পাঠানো হয়েছে
                    </button>
                )}
                {friendStatus === "pending_received" && (
                    <button
                        type="button"
                        disabled={pending}
                        className="social-btn-success min-h-11 w-full disabled:cursor-wait disabled:opacity-60 md:min-h-0 md:w-auto"
                        onClick={() => runFriendAction("pending_received")}
                    >
                        {pending ? "গ্রহণ করা হচ্ছে…" : "অনুরোধ গ্রহণ করুন"}
                    </button>
                )}
                {friendStatus === "friends" && (
                    <button
                        type="button"
                        onClick={() => runFriendAction("friends")}
                        className="social-btn-ghost min-h-11 w-full text-emerald-300 md:min-h-0 md:w-auto"
                    >
                        বন্ধু ✓
                    </button>
                )}
                <Link
                    href={`/profile/${user._id}`}
                    className="social-btn-ghost min-h-11 w-full md:min-h-0 md:w-auto"
                >
                    View full profile
                </Link>
            </div>
        </div>
    );
}

function NotificationsSummary({ items, onMarkAllSeen, onNotificationClick }) {
    const notifications = items || [];
    const recent = notifications.filter((item) => !item.seen).slice(0, 3);
    const totalCount = notifications.length;
    const unseenCount = notifications.reduce((sum, item) => sum + (item.seen ? 0 : 1), 0);
    if (totalCount === 0) {
        return (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                <Bell aria-hidden="true" size={44} className="text-amber-300/70" />
                <div className="mt-4 text-lg font-semibold text-white">No notifications yet</div>
                <div className="mt-2 text-sm text-zinc-400">নতুন কিছু এলে এখানে দেখাবে।</div>
            </div>
        );
    }
    return (
        <div className="flex h-full flex-col">
            <div className="border-b border-white/10 p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Notifications
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                    <span className="bangla-digits text-3xl font-bold text-white">
                        {formatBanglaNumber(unseenCount)}
                    </span>
                    <span className="text-sm text-zinc-400">
                        unread · {formatBanglaNumber(totalCount)} total
                    </span>
                </div>
                {unseenCount > 0 ? (
                    <button
                        type="button"
                        onClick={onMarkAllSeen}
                        className="social-btn-ghost mt-4 w-full justify-center text-sm"
                    >
                        Mark all as read
                    </button>
                ) : (
                    <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-sm font-semibold text-emerald-300">
                        <Check aria-hidden="true" size={16} /> You're all caught up
                    </div>
                )}
            </div>
            {recent.length > 0 && (
                <div className="chat-scroll min-h-0 flex-1 overflow-y-auto p-3">
                    <div className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                        Recent
                    </div>
                    {recent.map((item) => {
                        const meta = notificationMeta(item);
                        const Icon = meta.icon;
                        return (
                            <button
                                key={String(item._id)}
                                type="button"
                                onClick={() => onNotificationClick?.(item)}
                                className="social-row w-full text-left"
                            >
                                <span
                                    className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border ${meta.toneClass}`}
                                >
                                    <Icon aria-hidden="true" size={14} />
                                </span>
                                <span className="min-w-0 flex-1 truncate text-sm text-zinc-200">
                                    {meta.title}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

function EmptyPanel({ tab, onFocusSearch }) {
    const data =
        {
            chat: [MessageCircle, "একটি চ্যাট বেছে নিন", "অথবা বাঁ দিকের সার্চ থেকে নতুন কাউকে খুঁজুন", "খুঁজুন"],
            requests: [UserPlus, "একটি অনুরোধ বেছে নিন", "আসন্ন অনুরোধ গ্রহণ বা বাতিল করুন"],
            friends: [Users, "একটি বন্ধু বেছে নিন", "প্রোফাইল দেখতে কারো নাম চাপুন"]
        }[tab] || [Bell, "নোটিফিকেশন দেখুন", "বাঁ দিকের তালিকা থেকে একটি খুলুন"];
    const Icon = data[0];
    return (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <Icon className="mx-auto text-zinc-500" size={40} />
            <h2 className="mt-5 text-lg font-semibold text-white text-center">{data[1]}</h2>
            <p className="mt-2 text-sm text-zinc-400 text-center">{data[2]}</p>
            {data[3] && (
                <button type="button" onClick={onFocusSearch} className="social-btn-ghost mt-5">
                    {data[3]}
                </button>
            )}
        </div>
    );
}