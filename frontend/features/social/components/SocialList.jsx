"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link"; // ✅ NEW
import { Bell, ChevronRight, MessageCircle, UserPlus, Users } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useRequireAuth } from "@/hooks/useRequireAuth"; // ✅ NEW
import LoadingState from "@/components/LoadingState";
import UserAvatar from "./UserAvatar";
import NotificationIcon from "./NotificationIcon";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { formatTimeAgo } from "../utils/format";
import { groupByDay, notificationMeta, notificationStatus } from "../utils/notifications";
import { hoursUntilRetry } from "../utils/requestState";
import { useNotifications } from "@/hooks/useNotifications";
import AcademicLevelIcon from "@/features/academic/components/AcademicLevelIcon";

function nameFor(item) {
  if (!item) return "শিক্ষার্থী";
  return item?.profile?.username || item?.username || "শিক্ষার্থী";
}

function friendStatusFor(item) {
  if (item?.friendStatus) return item.friendStatus;
  if (item?.friendshipStatus === "friends") return "friends";
  if (item?.friendshipStatus === "pending_out") return "pending_sent";
  if (item?.friendshipStatus === "pending_in") return "pending_received";
  return "none";
}

function notificationType(item) {
  return typeof item?.type === "string" ? item.type : "";
}

// ✅ UPDATED: Wrapped with useRequireAuth for guests
function FriendActionButton({ user, status, onAction, isGuest }) {
  const requireAuth = useRequireAuth();
  const [pending, setPending] = useState(false);

  const config = {
    none: { label: "বন্ধু যোগ করুন", className: "social-btn-primary", disabled: false },
    pending_sent: { label: "অনুরোধ পাঠানো হয়েছে", className: "social-btn-ghost", disabled: true },
    pending_received: { label: "অনুরোধ গ্রহণ করুন", className: "social-btn-success", disabled: false },
    friends: { label: "বন্ধু ✓", className: "social-btn-ghost text-emerald-300", disabled: false }
  }[status] || null;

  if (!config) return null;

  return (
    <button
      type="button"
      disabled={config.disabled || pending}
      onClick={async (event) => {
        event.stopPropagation();
        
        // ✅ GUEST INTERCEPT
        if (isGuest) {
          requireAuth(() => {});
          return;
        }

        setPending(true);
        try {
          await onAction(user, status);
        } finally {
          setPending(false);
        }
      }}
      className={`${config.className} max-w-40 truncate px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {pending ? "…" : config.label}
    </button>
  );
}

function Row({ avatar, title, subtitle, right, onClick, active }) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-current={active ? "true" : undefined}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick();
        }
      }}
      className={`social-row w-full text-left ${active ? "social-row-active" : ""}`}
    >
      {avatar}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-zinc-100">{title}</span>
        {subtitle && <span className="block truncate text-xs text-zinc-500">{subtitle}</span>}
      </span>
      {right}
    </div>
  );
}

function UserRow({ user, onClick, right, active }) {
  const safeUser = user && typeof user === "object" ? user : { _id: "unknown", username: "শিক্ষার্থী" };
  return (
    <Row
      active={active}
      avatar={<UserAvatar user={safeUser} size="sm" />}
      title={
        <span className="inline-flex min-w-0 items-center gap-1">
          <AcademicLevelIcon user={safeUser} />
          {nameFor(safeUser)}
        </span>
      }
      subtitle={safeUser?.profile?.education_stream || safeUser?.profile?.institution || ""}
      right={right}
      onClick={onClick}
    />
  );
}

// ✅ NEW: Beautiful empty state for guests
function GuestEmptyState({ icon: Icon, title, detail }) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-white/[.04] text-zinc-400">
        <Icon size={24} />
      </div>
      <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm text-zinc-400">{detail}</p>
      <Link href="/login" className="social-btn-primary mt-5 px-6">
        লগ ইন করুন
      </Link>
    </div>
  );
}

export default function SocialList({
  tab,
  onTabChange,
  searching,
  searchResults,
  searchLoading,
  searchError,
  selectedChatUserId,
  selectedUser,
  onSelectChat,
  onSelectUser,
  notifications,
  onNotificationClick,
  onFriendBattleRespond,
  friends,
  incomingRequests,
  outgoingRequests,
  onFriendAction,
  onFriendStateChange,
  unseenCount,
  isGuest // ✅ NEW
}) {
  const { user: currentUser } = useAuth();
  const { clearFriendRequestNotification } = useNotifications();
  const [filter, setFilter] = useState("all");
  const [now, setNow] = useState(() => Date.now());
  const [respondingRequestIds, setRespondingRequestIds] = useState(() => new Set());
  const [requestError, setRequestError] = useState("");
  const [requestNotice, setRequestNotice] = useState("");
  const respondingRequestIdsRef = useRef(new Set());
  const [cancellingRequestIds, setCancellingRequestIds] = useState(() => new Set());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const tabs = [["chat", "চ্যাট"], ["requests", "অনুরোধ"], ["friends", "বন্ধু"], ["notifications", "বিজ্ঞপ্তি"]];
  const tabAccent = {
    chat: "social-tab-active-chat",
    requests: "social-tab-active-requests",
    friends: "social-tab-active-friends",
    notifications: "social-tab-active-notifications"
  };

  const safeFriends = Array.isArray(friends) ? friends : [];
  const safeIncomingRequests = Array.isArray(incomingRequests) ? incomingRequests : [];
  const safeOutgoingRequests = Array.isArray(outgoingRequests) ? outgoingRequests : [];
  const safeSearchResults = Array.isArray(searchResults) ? searchResults : [];
  const notificationItems = useMemo(() => (Array.isArray(notifications) ? notifications : []), [notifications]);

  const unreadChatSenders = useMemo(
    () =>
      new Set(
        notificationItems
          .filter((item) => item.type === "friend_chat" && !item.seen)
          .map((item) => String(item.payload?.senderId || item.actor || ""))
          .filter(Boolean)
      ),
    [notificationItems]
  );

  const hasUnreadChat = unreadChatSenders.size > 0;
  const hasUnreadRequests = notificationItems.some((item) => {
    const type = notificationType(item);
    return !item.seen && (type.startsWith("friend_request") || type.startsWith("friend_battle"));
  });

  const chatRows = safeFriends;

  const filteredNotifications = useMemo(() => {
    if (filter === "all") return notificationItems;
    if (filter === "unread") return notificationItems.filter((item) => !item.seen);
    if (filter === "messages") return notificationItems.filter((item) => item.type === "friend_chat");
    if (filter === "requests")
      return notificationItems.filter(
        (item) => notificationType(item).startsWith("friend_request") || notificationType(item).startsWith("friend_battle")
      );
    if (filter === "battles")
      return notificationItems.filter(
        (item) => notificationType(item).startsWith("battle") || notificationType(item).startsWith("friend_battle")
      );
    return notificationItems;
  }, [notificationItems, filter]);

  const groupedNotifications = useMemo(() => groupByDay(filteredNotifications), [filteredNotifications]);

  const respondRequest = async (userId, accept) => {
    const requestId = String(userId || "");
    if (!requestId || respondingRequestIdsRef.current.has(requestId)) return;
    setRequestError("");
    setRequestNotice("");
    respondingRequestIdsRef.current.add(requestId);
    setRespondingRequestIds((current) => new Set(current).add(requestId));
    try {
      await api(`/users/${encodeURIComponent(requestId)}/friend-response`, {
        method: "POST",
        body: JSON.stringify({ accept })
      });
      clearFriendRequestNotification(requestId);
      onFriendStateChange?.(requestId, accept ? "friends" : "none");
      setRequestNotice(accept ? "বন্ধুত্বের অনুরোধ গ্রহণ করা হয়েছে।" : "বন্ধুত্বের অনুরোধ প্রত্যাখ্যান করা হয়েছে।");
      window.dispatchEvent(new Event("social:refresh-requests"));
    } catch (error) {
      setRequestError(error.message || "অনুরোধটি সম্পন্ন করা যায়নি। তালিকাটি আবার হালনাগাদ করুন।");
      window.dispatchEvent(new Event("social:refresh-requests"));
    } finally {
      respondingRequestIdsRef.current.delete(requestId);
      setRespondingRequestIds((current) => {
        const next = new Set(current);
        next.delete(requestId);
        return next;
      });
    }
  };

  const cancelRequest = async (userId) => {
    const requestId = String(userId || "");
    if (!requestId || respondingRequestIdsRef.current.has(requestId)) return;
    respondingRequestIdsRef.current.add(requestId);
    setCancellingRequestIds((current) => new Set(current).add(requestId));
    setRequestError("");
    try {
      await api(`/users/${encodeURIComponent(requestId)}/friend-request`, { method: "DELETE" });
      clearFriendRequestNotification(requestId);
      onFriendStateChange?.(requestId, "none");
      window.dispatchEvent(new Event("social:refresh-requests"));
    } catch (error) {
      setRequestError(error.message || "অনুরোধ বাতিল করা যায়নি। আবার চেষ্টা করুন।");
      window.dispatchEvent(new Event("social:refresh-requests"));
    } finally {
      respondingRequestIdsRef.current.delete(requestId);
      setCancellingRequestIds((current) => {
        const next = new Set(current);
        next.delete(requestId);
        return next;
      });
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {requestError && (
        <div role="alert" className="mx-2 mt-1 rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-xs text-rose-200">
          {requestError}
        </div>
      )}
      {requestNotice && (
        <div role="status" className="mx-2 mt-1 rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-200">
          {requestNotice}
        </div>
      )}

      <div className={`grid grid-cols-4 gap-1 p-2 ${searching ? "pointer-events-none opacity-40" : ""}`}>
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            className={`social-tab focus-visible:outline-zinc-400 ${tab === id ? tabAccent[id] : "text-zinc-400 hover:bg-white/[.04] hover:text-white"}`}
          >
            {label}
            {id === "chat" && hasUnreadChat && <span aria-label="নতুন বার্তা" className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-rose-400" />}
            {id === "requests" && (safeIncomingRequests.length > 0 || hasUnreadRequests) && (
              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-rose-400" />
            )}
            {id === "notifications" && unseenCount > 0 && (
              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-rose-400" />
            )}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 p-2">
        {searching ? (
          searchLoading ? (
            <LoadingState compact title="খোঁজা হচ্ছে…" />
          ) : searchError ? (
            <div role="alert" className="p-6 text-center text-sm text-rose-300">
              {searchError}
            </div>
          ) : safeSearchResults.length === 0 ? (
            <div className="p-8 text-center text-lg font-semibold text-white">কোনো ব্যবহারকারী পাওয়া যায়নি</div>
          ) : (
            safeSearchResults.map((item) => (
              <UserRow
                key={item._id}
                user={item}
                active={String(selectedUser?._id) === String(item._id)}
                onClick={() => onSelectUser(item)}
                right={
                  <FriendActionButton 
                    user={item} 
                    status={friendStatusFor(item)} 
                    onAction={onFriendAction} 
                    isGuest={isGuest} // ✅ Pass isGuest
                  />
                }
              />
            ))
          )
        ) : tab === "chat" ? (
          isGuest ? (
            <GuestEmptyState 
              icon={MessageCircle} 
              title="চ্যাট করতে লগ ইন করুন" 
              detail="বন্ধুদের সাথে মেসেজ আদান-প্রদান করতে অ্যাকাউন্ট তৈরি করুন।" 
            />
          ) : chatRows.length ? (
            chatRows.map((item) => {
              const id = String(item._id || item.user || "");
              const hasUnreadMessage = unreadChatSenders.has(id);
              const safeItem = item && typeof item === "object" ? item : { _id: id, username: "শিক্ষার্থী" };
              return (
                <Row
                  key={id}
                  active={selectedChatUserId === id}
                  avatar={<UserAvatar user={safeItem} size="sm" />}
                  title={
                    <span className="inline-flex min-w-0 items-center gap-1">
                      <AcademicLevelIcon user={safeItem} />
                      {nameFor(safeItem)}
                    </span>
                  }
                  subtitle={<span className="social-chip social-chip-emerald">বন্ধু</span>}
                  right={
                    <span className="flex items-center gap-2">
                      {hasUnreadMessage && (
                        <span
                          role="img"
                          aria-label="অপঠিত বার্তা"
                          className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]"
                        />
                      )}
                      <MessageCircle aria-hidden="true" size={15} className="text-zinc-600" />
                    </span>
                  }
                  onClick={() =>
                    onSelectChat(id, {
                      ...safeItem,
                      ...(safeItem?.profile || {}),
                      _id: id,
                      username: nameFor(safeItem)
                    })
                  }
                />
              );
            })
          ) : (
            <EmptyList text="কোনো চ্যাট নেই" action="বন্ধু তালিকা" onAction={() => onTabChange("friends")} />
          )
        ) : tab === "requests" ? (
          isGuest ? (
            <GuestEmptyState 
              icon={UserPlus} 
              title="অনুরোধ দেখতে লগ ইন করুন" 
              detail="বন্ধুত্বের অনুরোধ পাঠাতে ও গ্রহণ করতে লগ ইন করুন।" 
            />
          ) : (
            <div className="space-y-4">
              {safeIncomingRequests.length === 0 && safeOutgoingRequests.length === 0 && (
                <div className="p-8 text-center">
                  <p className="text-base font-bold text-paper/80 md:text-lg md:font-semibold md:text-white">
                    No friend requests
                  </p>
                  <p className="mt-2 text-xs text-paper/50 md:text-sm md:text-zinc-400">
                    আপনার কোনো আসন্ন বা পাঠানো অনুরোধ নেই।
                  </p>
                </div>
              )}
              {safeIncomingRequests.length > 0 && (
                <section>
                  <div className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Incoming · <span className="bangla-digits">{formatBanglaNumber(safeIncomingRequests.length)}</span>
                  </div>
                  {safeIncomingRequests.map((item) => {
                    const target = item;
                    const selected = String(selectedUser?._id) === String(target?._id);
                    const pending = respondingRequestIds.has(String(target._id));
                    const safeTarget = target && typeof target === "object" ? target : { _id: "unknown", username: "শিক্ষার্থী" };
                    return (
                      <Row
                        key={target._id}
                        active={selected}
                        avatar={<UserAvatar user={safeTarget} size="sm" />}
                        title={
                          <span className="inline-flex min-w-0 items-center gap-1">
                            <AcademicLevelIcon user={safeTarget} />
                            {safeTarget.username || nameFor(safeTarget)}
                          </span>
                        }
                        subtitle={<span className="bangla-digits text-xs text-zinc-500">{formatTimeAgo(safeTarget.updatedAt)}</span>}
                        right={
                          <span className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              disabled={pending}
                              className="social-btn-success px-3 py-1.5 text-xs disabled:cursor-wait disabled:opacity-50"
                              onClick={(event) => {
                                event.stopPropagation();
                                respondRequest(target._id, true);
                              }}
                            >
                              {pending ? "…" : "Accept"}
                            </button>
                            <button
                              type="button"
                              disabled={pending}
                              className="social-btn-danger px-3 py-1.5 text-xs disabled:cursor-wait disabled:opacity-50"
                              onClick={(event) => {
                                event.stopPropagation();
                                respondRequest(target._id, false);
                              }}
                            >
                              {pending ? "…" : "Decline"}
                            </button>
                          </span>
                        }
                        onClick={() =>
                          onSelectUser({
                            ...safeTarget,
                            ...(safeTarget?.profile || {}),
                            friendshipStatus: "pending_in",
                            requestSentAt: safeTarget.updatedAt
                          })
                        }
                      />
                    );
                  })}
                </section>
              )}
              {safeOutgoingRequests.length > 0 && (
                <section>
                  <div className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Sent · <span className="bangla-digits">{formatBanglaNumber(safeOutgoingRequests.length)}</span>
                  </div>
                  {safeOutgoingRequests.map((item) => {
                    const target = item;
                    const selected = String(selectedUser?._id) === String(target?._id);
                    const sentAt = target.updatedAt;
                    const hours = hoursUntilRetry(sentAt);
                    const canCancel = String(target.requestedBy || "") === String(currentUser?._id);
                    const safeTarget = target && typeof target === "object" ? target : { _id: "unknown", username: "শিক্ষার্থী" };
                    return (
                      <Row
                        key={target._id}
                        active={selected}
                        avatar={<UserAvatar user={safeTarget} size="sm" />}
                        title={
                          <span className="inline-flex min-w-0 items-center gap-1">
                            <AcademicLevelIcon user={safeTarget} />
                            {safeTarget.username || nameFor(safeTarget)}
                          </span>
                        }
                        subtitle={<span className="bangla-digits text-xs text-zinc-500">{formatTimeAgo(sentAt)}</span>}
                        right={
                          <span className="flex shrink-0 items-center gap-2">
                            <span className="social-chip social-chip-amber">
                              {hours > 0 ? `Pending · ${hours}h` : "Pending"}
                            </span>
                            {canCancel && (
                              <button
                                type="button"
                                disabled={cancellingRequestIds.has(String(target._id))}
                                className="social-btn-ghost px-3 py-1.5 text-xs disabled:cursor-wait disabled:opacity-50"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  cancelRequest(target._id);
                                }}
                              >
                                {cancellingRequestIds.has(String(target._id)) ? "…" : "Cancel"}
                              </button>
                            )}
                          </span>
                        }
                        onClick={() =>
                          onSelectUser({
                            ...safeTarget,
                            ...(safeTarget?.profile || {}),
                            friendshipStatus: "pending_out",
                            requestSentAt: sentAt
                          })
                        }
                      />
                    );
                  })}
                </section>
              )}
            </div>
          )
        ) : tab === "friends" ? (
          isGuest ? (
            <GuestEmptyState 
              icon={Users} 
              title="বন্ধু তালিকা দেখতে লগ ইন করুন" 
              detail="বন্ধুদের সাথে ব্যাটল ও চ্যাট করতে লগ ইন করুন।" 
            />
          ) : safeFriends.length ? (
            safeFriends.map((item) => {
              const safeItem = item && typeof item === "object" ? item : { _id: "unknown", username: "শিক্ষার্থী" };
              return (
                <UserRow
                  key={String(safeItem._id)}
                  user={safeItem}
                  onClick={() => onSelectUser(safeItem)}
                  right={<ChevronRight aria-hidden="true" size={16} className="text-zinc-600" />}
                />
              );
            })
          ) : (
            <EmptyList
              text="এখনো বন্ধু নেই · প্রথম বন্ধু খুঁজুন"
              action="সার্চ করুন"
              onAction={() => {
                onTabChange("chat");
                document.querySelector("[data-social-search]")?.focus();
              }}
            />
          )
        ) : (
          <div>
            <div className="px-2 pb-2 pt-2">
              <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0">
                {[
                  { id: "all", label: "All" },
                  { id: "unread", label: "Unread", count: notificationItems.filter((item) => !item.seen).length },
                  { id: "messages", label: "Messages" },
                  { id: "requests", label: "Requests" },
                  { id: "battles", label: "Battles" }
                ].map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setFilter(chip.id)}
                    className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      filter === chip.id
                        ? "border-amber-400/50 bg-amber-400/15 text-amber-200"
                        : "border-white/10 bg-white/[.02] text-zinc-400 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    {chip.label}
                    {chip.count > 0 && <span className="bangla-digits ml-1">({formatBanglaNumber(chip.count)})</span>}
                  </button>
                ))}
              </div>
            </div>

            {!groupedNotifications.length && (
              <div className="px-5 py-10 text-center">
                <Bell aria-hidden="true" className="mx-auto text-zinc-500" size={40} />
                <div className="mt-3 text-base font-bold text-paper/80 md:text-lg md:font-semibold md:text-white">
                  All caught up
                </div>
                <div className="mt-2 text-xs text-paper/50 md:text-sm md:text-zinc-400">
                  নতুন কিছু এলে এখানে দেখাবে।
                </div>
              </div>
            )}

            {groupedNotifications.map(([label, items]) => (
              <div key={label}>
                <div className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  {label}
                </div>
                {items.map((item) => {
                  const meta = notificationMeta(item);
                  const isUnread = !item.seen;
                  const body = item.payload?.body || item.payload?.message || "";
                  const isFriendBattleInvite = item.type === "friend_battle_request";
                  const isFriendRequest = item.type === "friend_request";
                  const friendRequesterId = String(item.actor || item.payload?.senderId || "");
                  const friendRequestPending = respondingRequestIds.has(friendRequesterId);
                  const isExpired = notificationStatus(item, now) === "expired";
                  const isTerminalBattle = item.type === "friend_battle_abandoned";
                  const isInactive = isExpired || isTerminalBattle;

                  return (
                    <div
                      key={String(item._id)}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (!isFriendBattleInvite) onNotificationClick(item);
                      }}
                      onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) return;
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          if (!isFriendBattleInvite) onNotificationClick(item);
                        }
                      }}
                      className={`social-row w-full text-left ${isUnread && !isInactive ? "bg-white/[.02]" : ""} ${
                        isInactive ? "opacity-55" : ""
                      }`}
                    >
                      <span
                        className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border ${
                          isInactive
                            ? "border-zinc-700 bg-zinc-800/50 text-zinc-500"
                            : meta.toneClass
                        }`}
                      >
                        <NotificationIcon type={item.type} unseen={isUnread && !isInactive} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`truncate text-sm ${
                            isInactive ? "text-zinc-500" : isUnread ? "font-semibold text-white" : "text-zinc-300"
                          }`}
                        >
                          {meta.title}
                        </div>
                        {body && <div className="mt-0.5 line-clamp-1 text-xs text-zinc-500">{body}</div>}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="bangla-digits text-[11px] text-zinc-500">{formatTimeAgo(item.createdAt)}</span>
                        {isInactive ? (
                          <span className="text-[10px] font-semibold text-zinc-500">
                            {isTerminalBattle && item.payload?.terminalReason !== "expired" ? "বাতিল" : "মেয়াদ শেষ"}
                          </span>
                        ) : isFriendRequest && friendRequesterId ? (
                          <span className="flex gap-1">
                            <button
                              type="button"
                              disabled={friendRequestPending}
                              onClick={(event) => {
                                event.stopPropagation();
                                respondRequest(friendRequesterId, true);
                              }}
                              className="rounded-lg bg-emerald-500/15 px-2 py-1 text-[10px] font-semibold text-emerald-300 disabled:cursor-wait disabled:opacity-50"
                            >
                              {friendRequestPending ? "…" : "Accept"}
                            </button>
                            <button
                              type="button"
                              disabled={friendRequestPending}
                              onClick={(event) => {
                                event.stopPropagation();
                                respondRequest(friendRequesterId, false);
                              }}
                              className="rounded-lg bg-rose-500/15 px-2 py-1 text-[10px] font-semibold text-rose-300 disabled:cursor-wait disabled:opacity-50"
                            >
                              {friendRequestPending ? "…" : "Decline"}
                            </button>
                          </span>
                        ) : isFriendBattleInvite ? (
                          <span className="flex gap-1">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                onFriendBattleRespond(item, true);
                              }}
                              className="rounded-lg bg-emerald-500/15 px-2 py-1 text-[10px] font-semibold text-emerald-300"
                            >
                              গ্রহণ
                            </button>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                onFriendBattleRespond(item, false);
                              }}
                              className="rounded-lg bg-rose-500/15 px-2 py-1 text-[10px] font-semibold text-rose-300"
                            >
                              প্রত্যাখ্যান
                            </button>
                          </span>
                        ) : (
                          isUnread && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyList({ text, action, onAction }) {
  return (
    <div className="p-8 text-center">
      <Users aria-hidden="true" className="mx-auto mb-3 text-zinc-500" size={40} />
      <p className="text-base font-bold text-paper/80 md:text-lg md:font-semibold md:text-white">{text}</p>
      {action && (
        <button type="button" onClick={onAction} className="social-btn-ghost mt-4 px-3 py-1.5 text-xs">
          {action}
        </button>
      )}
    </div>
  );
}