"use client";

import {
    Building2,
    CalendarDays,
    Check,
    Clock3,
    GraduationCap,
    MessageCircle,
    Swords,
    UserPlus,
    X
} from "lucide-react";
// CHANGED: Import from the universal component location
import UserAvatar from "@/components/UserAvatar";
import AcademicLevelIcon from "@/features/academic/components/AcademicLevelIcon";
import { getPlayerBadgeInfo } from "@/features/badges/aura/auraTypes"; // ADDED
import {
    classForEducationYear,
    educationLevelLabel,
    educationStreams
} from "@/lib/education";

const streamStyles = {
    SCIENCE: "border-cyan-300/25 bg-cyan-300/10 text-cyan-200",
    ARTS: "border-rose-300/25 bg-rose-300/10 text-rose-200",
    COMMERCE: "border-amber-300/25 bg-amber-300/10 text-amber-200"
};

const baseButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:cursor-not-allowed disabled:opacity-50";

function joinedDate(value) {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString("bn-BD", { month: "long", year: "numeric" });
}

function FriendRequestStatus({ pending, children }) {
    return (
        <div role="status" className={`flex min-h-11 items-center gap-2.5 rounded-xl border px-3.5 py-2 text-sm font-semibold ${pending ? "border-amber-300/20 bg-amber-300/[.08] text-amber-100" : "border-emerald-300/20 bg-emerald-300/[.08] text-emerald-100"}`}>
            {pending ? <Clock3 size={17} aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
            <span>{children}</span>
        </div>
    );
}

export default function PublicProfileHero({
    profile,
    friendStatus,
    actionPending = false,
    onFriendAction,
    onReject,
    onMessage,
    onBattle
}) {
    const details = profile?.profile || {};
    const stream = educationStreams.find((item) => item.value === details.education_stream);
    const educationLevel = details.education_level;
    const classLevel = classForEducationYear(educationLevel, details.education_year);
    const joined = joinedDate(profile?.createdAt);
    const isFriend = friendStatus === "friends";
    const isIncomingRequest = friendStatus === "pending_received";
    const isOutgoingRequest = friendStatus === "pending_sent";

    // NORMALIZE DATA so the universal UserAvatar knows what to render
    const badgeInfo = getPlayerBadgeInfo(profile);
    const normalizedProfile = {
        ...profile,
        auraEnabled: badgeInfo.auraEnabled,
        badge: badgeInfo.badge,
        avatar: { url: profile.avatar?.url }
    };

    return (
        <section className="relative isolate rounded-[1.75rem] border border-white/[.08] bg-[#191c23] shadow-[0_20px_55px_rgba(0,0,0,.28)]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.75rem]">
                <div className="absolute inset-x-0 top-0 h-48 bg-[radial-gradient(ellipse_at_82%_0%,rgba(56,189,248,.22),transparent_65%),radial-gradient(ellipse_at_5%_10%,rgba(139,92,246,.16),transparent_55%)]" />
                <div className="absolute -right-20 top-24 h-56 w-56 rounded-full bg-sky-400/[.06] blur-3xl" />
            </div>

            <div className="relative p-4 sm:p-7">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">

                    {/* CHANGED: Use our universal component with containerClassName */}
                    <UserAvatar
                        user={normalizedProfile}
                        size="lg"
                        containerClassName="h-20 w-20 sm:h-24 sm:w-24 shrink-0"
                        variant="figure"
                    />

                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <h1 className="max-w-full truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">
                                <AcademicLevelIcon user={profile} />
                                {profile?.username || "শিক্ষার্থী"}
                            </h1>
                            {isFriend && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-300/[.08] px-2.5 py-1 text-xs font-semibold text-emerald-200">
                                    <Check size={13} aria-hidden="true" />বন্ধু
                                </span>
                            )}
                        </div>

                        <p className="mt-1 break-all text-sm text-zinc-400">@{profile?.username || "শিক্ষার্থী"}</p>

                        <div className="mt-3 flex flex-wrap gap-2">
                            {educationLevel && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/20 bg-sky-300/[.08] px-3 py-1.5 text-xs font-semibold text-sky-100">
                                    <GraduationCap size={14} aria-hidden="true" />
                                    {educationLevelLabel(educationLevel)}
                                    {classLevel ? ` · ${classLevel} শ্রেণি` : ""}
                                </span>
                            )}
                            {stream && (
                                <span className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${streamStyles[stream.value] || "border-white/10 bg-white/[.04] text-zinc-300"}`}>
                                    {stream.label}
                                </span>
                            )}
                            {joined && (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[.08] bg-white/[.035] px-3 py-1.5 text-xs text-zinc-300">
                                    <CalendarDays size={13} aria-hidden="true" />যোগ দিয়েছেন {joined}
                                </span>
                            )}
                        </div>

                        {details.institution && (
                            <p className="mt-4 inline-flex max-w-full items-center gap-2 rounded-xl border border-white/[.07] bg-white/[.035] px-3 py-2 text-sm text-zinc-200">
                                <Building2 size={16} className="shrink-0 text-violet-300" aria-hidden="true" />
                                <span className="break-words">{details.institution}</span>
                            </p>
                        )}

                        <div className="mt-4 rounded-2xl border border-white/[.07] bg-[#111318]/65 px-4 py-3.5">
                            <p className="text-[11px] font-semibold uppercase tracking-[.12em] text-zinc-500">পরিচিতি</p>
                            <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300">
                                {details.bio?.trim() || "এই শিক্ষার্থী এখনো কোনো পরিচিতি যোগ করেনি।"}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="mt-5 rounded-2xl border border-white/[.07] bg-[#111318]/70 p-3.5 sm:p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-white">একসাথে শেখা যাক</p>
                            <p className="mt-1 text-xs leading-5 text-zinc-400">
                                {isFriend
                                    ? "বন্ধুর সঙ্গে কথা বলো বা ব্যাটলে চ্যালেঞ্জ করো।"
                                    : isIncomingRequest
                                        ? "বন্ধুত্বের অনুরোধটি গ্রহণ বা প্রত্যাখ্যান করো।"
                                        : isOutgoingRequest
                                            ? "তোমার অনুরোধের উত্তরের অপেক্ষায় আছে।"
                                            : "বন্ধু হলে মেসেজ ও ব্যাটল—দুটোই করতে পারবে।"}
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2 sm:justify-end">
                            {friendStatus === "none" && (
                                <button
                                    type="button"
                                    onClick={() => onFriendAction("none")}
                                    disabled={actionPending}
                                    className={`${baseButton} bg-gradient-to-r from-sky-500 to-blue-500 text-white shadow-[0_8px_24px_rgba(14,165,233,.2)] hover:from-sky-400 hover:to-blue-400`}
                                >
                                    <UserPlus size={16} aria-hidden="true" />
                                    {actionPending ? "অনুরোধ পাঠানো হচ্ছে…" : "বন্ধু যোগ করুন"}
                                </button>
                            )}

                            {isOutgoingRequest && <FriendRequestStatus pending>অনুরোধ পাঠানো হয়েছে</FriendRequestStatus>}

                            {isIncomingRequest && (
                                <>
                                    <FriendRequestStatus pending>বন্ধুত্বের অনুরোধ</FriendRequestStatus>
                                    <button
                                        type="button"
                                        onClick={() => onFriendAction("pending_received")}
                                        disabled={actionPending}
                                        className={`${baseButton} bg-emerald-500 text-white hover:bg-emerald-400`}
                                    >
                                        <Check size={16} aria-hidden="true" />
                                        {actionPending ? "গ্রহণ হচ্ছে…" : "গ্রহণ করুন"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onReject}
                                        disabled={actionPending}
                                        className={`${baseButton} border border-white/10 bg-white/[.04] text-zinc-300 hover:bg-white/[.08]`}
                                    >
                                        <X size={15} aria-hidden="true" />
                                        {actionPending ? "অপেক্ষা করুন…" : "প্রত্যাখ্যান"}
                                    </button>
                                </>
                            )}

                            {isFriend && <FriendRequestStatus>তোমরা এখন বন্ধু</FriendRequestStatus>}

                            <button
                                type="button"
                                onClick={onMessage}
                                disabled={!isFriend}
                                title={!isFriend ? "মেসেজ করতে আগে বন্ধু হতে হবে" : undefined}
                                className={`${baseButton} border border-violet-300/20 bg-violet-300/[.08] text-violet-100 hover:bg-violet-300/[.14]`}
                            >
                                <MessageCircle size={16} aria-hidden="true" />মেসেজ
                            </button>
                            <button
                                type="button"
                                onClick={onBattle}
                                disabled={!isFriend}
                                title={!isFriend ? "ব্যাটল করতে আগে বন্ধু হতে হবে" : undefined}
                                className={`${baseButton} border border-amber-300/20 bg-amber-300/[.08] text-amber-100 hover:bg-amber-300/[.14]`}
                            >
                                <Swords size={16} aria-hidden="true" />ব্যাটল
                            </button>

                            {isFriend && (
                                <button
                                    type="button"
                                    onClick={() => onFriendAction("friends")}
                                    disabled={actionPending}
                                    className={`${baseButton} border border-rose-300/15 bg-rose-300/[.04] text-rose-200/80 hover:bg-rose-300/[.1]`}
                                >
                                    <X size={15} aria-hidden="true" />বন্ধু সরান
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}