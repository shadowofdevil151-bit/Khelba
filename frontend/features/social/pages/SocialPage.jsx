"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useNotifications } from "@/hooks/useNotifications";
import { useAuth } from "@/hooks/useAuth";
import { useAnalytics } from "@/contexts/AnalyticsProvider";
import {
  CACHE_TTL,
  cache,
  cacheKeys,
  invalidateFriendshipCache,
  invalidateSocialCache
} from "@/lib/cache";
import LoadingState from "@/components/LoadingState";
import RequestErrorState from "@/components/RequestErrorState";
import { notificationAction, notificationStatus } from "../utils/notifications";
import SocialSearch from "../components/SocialSearch";
import SocialList from "../components/SocialList";
import SocialRightPanel from "../components/SocialRightPanel";

export default function SocialPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const isGuest = !user; // ✅ NEW: Detect guest mode

  const { resumeVersion } = useAnalytics();
  const {
    items: notifications,
    unseenCount,
    snapshotLoaded: notificationsSnapshotLoaded,
    markSeen,
    clearChatNotification,
    clearFriendRequestNotification
  } = useNotifications();

  const friendRequestNotificationIds = notifications
    .filter((item) => item.type === "friend_request")
    .map((item) => String(item._id))
    .sort()
    .join(",");

  const [tab, setTab] = useState("chat");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedChatUserId, setSelectedChatUserId] = useState(null);
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [mobileView, setMobileView] = useState("list");
  const [friends, setFriends] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [friendsLoaded, setFriendsLoaded] = useState(false);
  const [friendsError, setFriendsError] = useState("");
  const [removeFriendTarget, setRemoveFriendTarget] = useState(null);
  const [friendActionPending, setFriendActionPending] = useState(false);
  const [friendActionError, setFriendActionError] = useState("");
  const [visualViewport, setVisualViewport] = useState(null);

  const searchControllerRef = useRef(null);
  const friendsRequestRef = useRef(null);
  const friendsReloadRequestedRef = useRef(false);
  const loadFriendsRef = useRef(null);
  const openedChatFromQueryRef = useRef(null);
  const previousFriendRequestNotificationIdsRef = useRef(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    const updateViewport = () => {
      const nextViewport = {
        height: Math.round(viewport?.height || window.innerHeight),
        top: Math.round(viewport?.offsetTop || 0)
      };
      setVisualViewport((current) =>
        current?.height === nextViewport.height && current?.top === nextViewport.top
          ? current
          : nextViewport
      );
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);
    viewport?.addEventListener("resize", updateViewport);
    viewport?.addEventListener("scroll", updateViewport);
    return () => {
      window.removeEventListener("resize", updateViewport);
      viewport?.removeEventListener("resize", updateViewport);
      viewport?.removeEventListener("scroll", updateViewport);
    };
  }, []);

  const loadFriends = useCallback((refreshIfPending = false) => {
    // ✅ GUEST GUARD: Don't fetch private data for guests
    if (isGuest) {
      setFriends([]);
      setFriendsLoaded(true);
      setFriendsLoading(false);
      return Promise.resolve();
    }

    const friendsCacheKey = cacheKeys.friendsList();
    const cachedMeta = cache.getWithMeta(friendsCacheKey);
    const cachedFriends = Array.isArray(cachedMeta?.data) ? cachedMeta.data : null;

    if (cachedFriends) {
      setFriends(cachedFriends);
      setFriendsLoaded(true);
      setFriendsLoading(false);
    }

    if (friendsRequestRef.current) {
      if (refreshIfPending) friendsReloadRequestedRef.current = true;
      return friendsRequestRef.current;
    }

    setFriendsLoading(!cachedFriends);
    setFriendsError("");

    const request = (async () => {
      try {
        const body = await api("/users/friends", { cache: "no-store" });
        if (!Array.isArray(body.data)) {
          throw new Error("বন্ধুদের তালিকার উত্তরটি সঠিক নয়।");
        }
        cache.set(
          friendsCacheKey,
          body.data,
          CACHE_TTL.SOCIAL_LIST,
          undefined,
          CACHE_TTL.SOCIAL_LIST * 5
        );
        setFriends(body.data);
      } catch (requestError) {
        setFriendsError(requestError.message || "বন্ধুদের তালিকা লোড করা যায়নি।");
      } finally {
        setFriendsLoading(false);
        setFriendsLoaded(true);
      }
    })();

    friendsRequestRef.current = request;

    const finishRequest = () => {
      if (friendsRequestRef.current !== request) return;
      friendsRequestRef.current = null;
      if (friendsReloadRequestedRef.current) {
        friendsReloadRequestedRef.current = false;
        void loadFriendsRef.current?.();
      }
    };

    request.then(finishRequest, finishRequest);
    return request;
  }, [isGuest]); // ✅ Added isGuest to deps

  useEffect(() => {
    loadFriendsRef.current = loadFriends;
  }, [loadFriends]);

  useEffect(() => {
    loadFriends(resumeVersion > 0);
  }, [loadFriends, resumeVersion]);

  useEffect(() => {
    if (isGuest) return; // ✅ Skip for guests
    if (!notificationsSnapshotLoaded) {
      previousFriendRequestNotificationIdsRef.current = null;
      return;
    }
    const previousIds = previousFriendRequestNotificationIdsRef.current;
    previousFriendRequestNotificationIdsRef.current = friendRequestNotificationIds;
    if (previousIds === null || previousIds === friendRequestNotificationIds) return;
    invalidateSocialCache();
    loadFriends(true);
  }, [friendRequestNotificationIds, loadFriends, notificationsSnapshotLoaded, isGuest]);

  // Find the search useEffect in SocialPage.jsx (around line 135)
  useEffect(() => {
    const query = searchQuery.trim();
    searchControllerRef.current?.abort();
    setSearchError("");
    if (query.length < 2) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    // ✅ FIX: Use the correct cache key depending on auth state
    const searchCacheKey = isGuest
      ? cacheKeys.publicUserSearch(query)
      : cacheKeys.userSearch(query);

    const cachedMeta = cache.getWithMeta(searchCacheKey);
    const cachedResults = Array.isArray(cachedMeta?.data) ? cachedMeta.data : null;

    if (cachedResults) {
      setSearchResults(cachedResults);
      setSearchLoading(false);
      if (cachedMeta.isFresh) return;
    } else {
      setSearchResults([]);
    }

    const controller = new AbortController();
    searchControllerRef.current = controller;

    const timer = setTimeout(async () => {
      setSearchLoading(!cachedResults);
      try {
        let data;
        if (isGuest) {
          const params = new URLSearchParams({ username: query });
          const body = await api(`/public/users/search?${params}`, { signal: controller.signal });
          data = body.data || [];
        } else {
          const body = await api("/users/search", {
            method: "POST",
            body: JSON.stringify({ username: query }),
            signal: controller.signal
          });
          data = body.data?.users || body.data || [];
        }

        const filtered = data.filter((item) => String(item._id) !== String(user?._id));

        if (!controller.signal.aborted) {
          cache.set(
            searchCacheKey,
            filtered,
            CACHE_TTL.USER_SEARCH,
            undefined,
            CACHE_TTL.USER_SEARCH * 5
          );
          setSearchResults(filtered);
        }
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          if (!cachedResults) setSearchResults([]);
          setSearchError(requestError.message || "সার্চ করা যায়নি। আবার চেষ্টা করুন।");
        }
      } finally {
        if (!controller.signal.aborted) setSearchLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, user?._id, resumeVersion, isGuest]); // ✅ isGuest is already in deps
  useEffect(() => {
    const handler = () => {
      invalidateSocialCache();
      loadFriends(true);
    };
    window.addEventListener("social:refresh-requests", handler);
    return () => window.removeEventListener("social:refresh-requests", handler);
  }, [loadFriends]);

  useEffect(() => {
    const requestedTab = searchParams.get("tab");
    if (["chat", "requests", "friends", "notifications"].includes(requestedTab)) {
      setTab(requestedTab);
    }

    const userId = searchParams.get("userId");
    if (!userId || openedChatFromQueryRef.current === userId) return;
    openedChatFromQueryRef.current = userId;
    setTab("chat");
    setSelectedChatUserId(userId);
    setSelectedUser(null);
    setMobileView("detail");

    api(`/users/${encodeURIComponent(userId)}/profile`)
      .then((body) => setSelectedChatUser(body.data))
      .catch(() => setSelectedChatUser(null));
  }, [searchParams]);

  useEffect(() => {
    const handler = async () => {
      if (!selectedUser?._id) return;
      try {
        const body = await api(`/users/${selectedUser._id}/profile`);
        setSelectedUser(body.data);
      } catch { }
    };
    window.addEventListener("social:refresh-user", handler);
    return () => window.removeEventListener("social:refresh-user", handler);
  }, [selectedUser?._id]);

  const selectChat = (userId, person = null) => {
    setSelectedChatUserId(String(userId));
    setSelectedChatUser(person);
    setSelectedUser(null);
    setMobileView("detail");
  };

  const selectUser = (person) => {
    setSelectedUser(person);
    setSelectedChatUserId(null);
    setMobileView("detail");
  };

  const clearSelection = () => {
    setSelectedChatUserId(null);
    setSelectedChatUser(null);
    setSelectedUser(null);
  };

  const updateFriendState = (targetId, friendStatus) => {
    invalidateFriendshipCache(targetId);
    const friendshipStatus =
      friendStatus === "friends"
        ? "friends"
        : friendStatus === "pending_sent"
          ? "pending_out"
          : friendStatus === "pending_received"
            ? "pending_in"
            : "none";
    const requestSentAt =
      friendStatus === "pending_sent" ? new Date().toISOString() : null;

    const update = (item) =>
      String(item?._id) === String(targetId)
        ? { ...item, friendStatus, friendshipStatus, requestSentAt }
        : item;

    setSearchResults((items) => items.map(update));
    setSelectedUser((item) =>
      item && String(item._id) === String(targetId) ? update(item) : item
    );
  };

  const handleFriendAction = async (target, requestedStatus) => {
    const targetId = target?._id;
    if (!targetId) return false;

    if (requestedStatus === "friends") {
      setFriendActionError("");
      setRemoveFriendTarget(target);
      return true;
    }

    setFriendActionError("");
    try {
      if (requestedStatus === "pending_received") {
        await api(`/users/${targetId}/friend-response`, {
          method: "POST",
          body: JSON.stringify({ accept: true })
        });
        clearFriendRequestNotification(targetId);
      } else if (requestedStatus === "none") {
        await api(`/users/${targetId}/friend-request`, {
          method: "POST",
          body: JSON.stringify({})
        });
      } else {
        return true;
      }
      updateFriendState(targetId, requestedStatus === "pending_received" ? "friends" : "pending_sent");
      await loadFriends();
      return true;
    } catch (requestError) {
      setFriendActionError(requestError.message || "বন্ধুত্বের অনুরোধটি সম্পন্ন করা যায়নি।");
      return false;
    }
  };

  const removeFriend = async () => {
    if (!removeFriendTarget?._id || friendActionPending) return;
    setFriendActionPending(true);
    setFriendActionError("");
    try {
      await api(`/users/friends/${removeFriendTarget._id}`, { method: "DELETE" });
      updateFriendState(removeFriendTarget._id, "none");
      await loadFriends();
      setRemoveFriendTarget(null);
    } catch (requestError) {
      setFriendActionError(requestError.message || "বন্ধুকে সরানো যায়নি।");
    } finally {
      setFriendActionPending(false);
    }
  };

  const handleNotificationClick = (item) => {
    markSeen([String(item._id)]).catch(() => { });
    const action = notificationAction(item);
    if (!action) return;

    if (action.kind === "open_chat") {
      setSelectedChatUserId(action.senderId);
      setSelectedUser(null);
      setTab("chat");
      clearChatNotification(action.senderId);
      setMobileView("detail");
    } else if (action.kind === "switch_tab") {
      setTab(action.tab);
      if (action.tab === "requests") {
        window.dispatchEvent(new Event("social:refresh-requests"));
      }
    } else if (action.kind === "route") {
      router.push(action.href);
    }
  };

  const respondFriendBattle = async (item, accept) => {
    const requestId = item?.payload?.requestId;
    if (!requestId || notificationStatus(item) === "expired") return;

    try {
      if (accept) {
        markSeen([String(item._id)]).catch(() => { });
        router.push(`/battle?battleRequestId=${encodeURIComponent(requestId)}`);
        return;
      }
      await api(`/friend-battles/${encodeURIComponent(requestId)}/reject`, { method: "POST" });
      markSeen([String(item._id)]).catch(() => { });
    } catch (requestError) {
      setFriendActionError(requestError.message || "ব্যাটল অনুরোধটি সম্পন্ন করা যায়নি।");
    }
  };

  const incomingRequests = Array.isArray(friends)
    ? friends.filter(
      (item) => item?.status === "requested" && String(item.requestedBy) !== String(user?._id)
    )
    : [];

  const outgoingRequests = Array.isArray(friends)
    ? friends.filter(
      (item) => item?.status === "requested" && String(item.requestedBy) === String(user?._id)
    )
    : [];

  const toPerson = (item, friendshipStatus) => {
    if (!item) return null;
    const profile = item.profile || {};
    const userId = String(item.user || item._id || "");
    return {
      _id: userId,
      username: profile.username || item.username || "শিক্ষার্থী",
      avatar: profile.avatar || profile.avatarUrl || null,
      profile: {
        username: profile.username || item.username || "শিক্ষার্থী",
        education_stream: profile.education_stream || "",
        institution: profile.institution || "",
        avatar: profile.avatar || profile.avatarUrl || null,
        ...profile
      },
      badge: item.badge || { hasBadge: false, code: null },
      badgeInfo: item.badgeInfo || profile.badgeInfo || null,
      auraEnabled: item.auraEnabled ?? profile.auraEnabled ?? false,
      requestedBy: item.requestedBy,
      updatedAt: item.updatedAt || item.createdAt || new Date().toISOString(),
      friendshipStatus,
      ...item
    };
  };

  const acceptedFriends = Array.isArray(friends)
    ? friends.filter((item) => item?.status === "accepted").map((item) => toPerson(item, "friends")).filter(Boolean)
    : [];

  const incomingPeople = incomingRequests.map((item) => toPerson(item, "pending_in")).filter(Boolean);
  const outgoingPeople = outgoingRequests.map((item) => toPerson(item, "pending_out")).filter(Boolean);

  return (
    <div className="flex h-[calc(100dvh-9rem)] flex-col overflow-hidden p-2 md:h-[calc(100dvh-3rem)] md:p-0">
      <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-[340px_minmax(0,1fr)]">
        <section
          className={`flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#14161b] ${mobileView === "detail" ? "hidden md:flex" : "flex"
            }`}
        >
          <SocialSearch query={searchQuery} onChange={setSearchQuery} loading={searchLoading} />
          {friendsError && friends.length > 0 && (
            <div role="status" className="flex shrink-0 items-center justify-between gap-2 border-b border-amber-300/10 bg-amber-300/[.04] px-3 py-2 text-[11px] text-amber-100/80">
              <span>তালিকা হালনাগাদ হয়নি; সংরক্ষিত তালিকা দেখানো হচ্ছে।</span>
              <button type="button" onClick={() => loadFriends(true)} className="shrink-0 font-semibold text-amber-100 hover:text-white">
                আবার চেষ্টা করুন
              </button>
            </div>
          )}
          <div className="chat-scroll min-h-0 flex-1 overflow-y-auto">
            {!friendsLoaded && friendsLoading ? (
              <LoadingState compact title="তালিকা লোড হচ্ছে…" />
            ) : friendsError && friends.length === 0 ? (
              <RequestErrorState
                title="সামাজিক তালিকা লোড করা যায়নি"
                detail={friendsError}
                onRetry={() => {
                  loadFriends();
                }}
              />
            ) : (
              <SocialList
                tab={tab}
                onTabChange={(nextTab) => {
                  setTab(nextTab);
                  clearSelection();
                }}
                searching={searchQuery.trim().length >= 2}
                searchResults={searchResults}
                searchError={searchError}
                searchLoading={searchLoading}
                selectedChatUserId={selectedChatUserId}
                selectedChatUser={selectedChatUser}
                selectedUser={selectedUser}
                onSelectChat={selectChat}
                onSelectUser={selectUser}
                notifications={notifications}
                onNotificationClick={handleNotificationClick}
                onFriendBattleRespond={respondFriendBattle}
                friends={acceptedFriends}
                incomingRequests={incomingPeople}
                outgoingRequests={outgoingPeople}
                onFriendAction={handleFriendAction}
                onFriendStateChange={updateFriendState}
                unseenCount={unseenCount}
                isGuest={isGuest} // ✅ NEW: Pass isGuest flag
              />
            )}
          </div>
        </section>

        <section
          className={`${mobileView === "detail" ? "social-mobile-detail z-50 flex" : "hidden"
            } min-h-0 flex-col overflow-hidden bg-[#18191e] md:static md:z-auto md:h-auto md:flex md:rounded-2xl md:border md:border-white/10 md:bg-[#14161b]`}
          style={
            visualViewport
              ? {
                "--social-viewport-height": `${visualViewport.height}px`,
                "--social-viewport-top": `${visualViewport.top}px`
              }
              : undefined
          }
        >
          <SocialRightPanel
            tab={tab}
            selectedChatUserId={selectedChatUserId}
            selectedChatUser={selectedChatUser}
            selectedUser={selectedUser}
            onClearSelection={clearSelection}
            onStartChat={selectChat}
            onSelectUser={selectUser}
            onFriendAction={handleFriendAction}
            onBack={() => setMobileView("list")}
            unseenCount={unseenCount}
            onMarkAllSeen={() => markSeen([])}
            notifications={notifications}
            onNotificationClick={handleNotificationClick}
            mobileView={mobileView}
            onFocusSearch={() => {
              setMobileView("list");
              document.querySelector("[data-social-search]")?.focus();
            }}
          />
        </section>
      </div>

      {friendActionError && !removeFriendTarget && (
        <div
          role="alert"
          className="fixed bottom-5 right-5 z-40 max-w-sm rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-200 shadow-xl"
        >
          {friendActionError}
        </div>
      )}

      {removeFriendTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !friendActionPending) {
              setRemoveFriendTarget(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-friend-title"
            className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#14161b] p-5 shadow-2xl"
          >
            <h2 id="remove-friend-title" className="text-base font-semibold text-zinc-100">
              বন্ধু তালিকা থেকে সরাবেন?
            </h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">
              {removeFriendTarget.username || "এই বন্ধুকে"} কে বন্ধু তালিকা থেকে সরাতে চান?
            </p>
            {friendActionError && (
              <p role="alert" className="mt-3 text-sm text-rose-300">
                {friendActionError}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemoveFriendTarget(null)}
                disabled={friendActionPending}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-zinc-300 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={removeFriend}
                disabled={friendActionPending}
                className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/25 disabled:cursor-wait disabled:opacity-50"
              >
                {friendActionPending ? "সরানো হচ্ছে…" : "সরান"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}