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
