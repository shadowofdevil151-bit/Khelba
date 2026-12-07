"use client";

import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { connectSocket } from "@/lib/socket";
import { useAuth } from "@/hooks/useAuth";
import { authApi } from "@/lib/api";

export const NotificationContext = createContext(null);

function uniqueById(items) {
    const seen = new Set();
    return (Array.isArray(items) ? items : []).filter((item) => {
        const id = String(item?._id || "");
        if (!id || seen.has(id)) return false;
        seen.add(id);
        return true;
    });
}

function mergeNotification(current, item) {
    if (!item) return current;
    const newActor = String(item.actor || item.payload?.senderId || "");
    const deduplicateByActor = ["friend_request", "friend_battle_request"].includes(item.type);
    const base = deduplicateByActor && newActor
        ? current.filter((existing) => existing.type !== item.type
            || String(existing.actor || existing.payload?.senderId || "") !== newActor)
        : current;
    return uniqueById([item, ...base]);
}

export function NotificationProvider({ children }) {
    const { user, ready, retryAuth } = useAuth();
    const [items, setItems] = useState([]);
    const [connected, setConnected] = useState(false);
    const [snapshotLoaded, setSnapshotLoaded] = useState(false);
    const socketRef = useRef(null);

    useEffect(() => {
        if (!ready || !user?._id) {
            setItems([]);
            setConnected(false);
            setSnapshotLoaded(false);
            return undefined;
        }
        setItems([]);
        setSnapshotLoaded(false);
        const pendingNotifications = new Map();
        const deletedNotificationIds = new Set();
        let authRefreshPromise = null;
        const socket = connectSocket("/notifications", { autoConnect: false });
        socketRef.current = socket;
        const applySnapshot = (snapshot) => {
            const ordered = Array.isArray(snapshot)
                ? [...snapshot].reverse().filter((item) => !deletedNotificationIds.has(String(item._id)))
                : [];
            ordered.push(...pendingNotifications.values());
            setItems(ordered.reduce((current, item) => mergeNotification(current, item), []));
            pendingNotifications.clear();
            deletedNotificationIds.clear();
            setSnapshotLoaded(true);
        };
        const onConnect = () => {
            setConnected(true);
        };
        const onDisconnect = () => setConnected(false);
        const onConnectError = (error) => {
            setConnected(false);
            if (error?.data?.code !== "AUTHENTICATION_FAILED" || authRefreshPromise) return;

            authRefreshPromise = authApi.refresh()
                .then(() => {
                    if (socketRef.current === socket && !socket.connected) socket.connect();
                })
                .catch((refreshError) => {
                    if (
                        socketRef.current === socket
                        && refreshError.status
                        && refreshError.status < 500
                        && refreshError.status !== 429
                    ) {
                        void retryAuth();
                    }
                })
                .finally(() => {
                    authRefreshPromise = null;
                });
        };
        const onSnapshot = applySnapshot;
        const onNew = (item) => {
            const id = String(item?._id || "");
            if (id) {
                pendingNotifications.delete(id);
                pendingNotifications.set(id, item);
                deletedNotificationIds.delete(id);
            }
            setItems((current) => mergeNotification(current, item));
        };
        const onDeleted = (id) => {
            const deletedId = String(id);
            pendingNotifications.delete(deletedId);
            deletedNotificationIds.add(deletedId);
            setItems((current) => current.filter((item) => String(item._id) !== deletedId));
        };
        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);
        socket.on("connect_error", onConnectError);
        socket.on("notification:snapshot", onSnapshot);
        socket.on("notification:new", onNew);
        socket.on("notification:deleted", onDeleted);
        socket.connect();
        return () => {
            socket.off("connect", onConnect);
            socket.off("disconnect", onDisconnect);
            socket.off("connect_error", onConnectError);
            socket.off("notification:snapshot", onSnapshot);
            socket.off("notification:new", onNew);
            socket.off("notification:deleted", onDeleted);
            socket.disconnect();
            if (socketRef.current === socket) socketRef.current = null;
        };
    }, [ready, retryAuth, user?._id]);

    const markSeen = useCallback(async (ids) => {
        const selected = Array.isArray(ids) ? ids.map(String) : [];
        const socket = socketRef.current;
        if (!socket?.connected) {
            throw new Error("Notifications are disconnected. Please try again.");
        }

        await new Promise((resolve, reject) => {
            socket.timeout(5000).emit(
                "notification:seen",
                selected.length ? selected : null,
                (error, response) => {
                    if (error) {
                        reject(new Error("Could not update notification status. Please try again."));
                    } else if (!response?.success) {
                        reject(new Error(response?.message || "Could not update notification status."));
                    } else {
                        resolve(response);
                    }
                }
            );
        });
        const seenAt = new Date().toISOString();
        setItems((current) => current.map((item) =>
            !selected.length || selected.includes(String(item._id))
                ? { ...item, seen: true, seenAt }
                : item
        ));
    }, []);

    const clearChatNotification = useCallback((senderId) => {
        setItems((current) => current.filter((item) =>
            !(item.type === "friend_chat"
                && String(item.actor || item.payload?.senderId) === String(senderId))
        ));
    }, []);

    const clearFriendRequestNotification = useCallback((actorId) => {
        setItems((current) => current.filter((item) =>
            !(item.type === "friend_request" && String(item.actor || "") === String(actorId))
        ));
    }, []);

    const unseenCount = useMemo(() => items.reduce((total, item) => total + (item.seen ? 0 : 1), 0), [items]);
    const value = useMemo(() => ({
        items,
        unseenCount,
        connected,
        snapshotLoaded,
        markSeen,
        clearChatNotification,
        clearFriendRequestNotification
    }), [items, unseenCount, connected, snapshotLoaded, markSeen, clearChatNotification, clearFriendRequestNotification]);

    return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
