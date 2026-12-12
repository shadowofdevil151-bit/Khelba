import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen, Check, Coins, Crown, History, LoaderCircle, RefreshCw, Sparkles, Swords, Target, TrendingUp, Trophy, X } from "lucide-react";
import SubjectArtwork from "@/features/academy/components/SubjectArtwork";
import BadgeAura from "@/components/BadgeAura";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import AcademicLevelIcon from "@/features/academic/components/AcademicLevelIcon";
import { getBadgePortraitUrl, getPlayerBadgeInfo } from "@/features/badges/aura/auraTypes";

const BANGLA_SECTIONS = [
    { id: "prose", name: "গদ্য" },
    { id: "poem", name: "পদ্য" },
    { id: "extra", name: "সহপাঠ" }
];

function formatBattleHistoryDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? ""
        : date.toLocaleDateString("bn-BD", { day: "numeric", month: "short" });
}

function LobbyPlayerAvatar({ player }) {
    const avatar = getBadgePortraitUrl(player) || player?.avatar_url || player?.avatar?.url || player?.avatar || player?.avatarUrl || player?.profileImage || player?.image?.url || "/avatar-placeholder.png";
    return (
        <BadgeAura {...getPlayerBadgeInfo(player)} size="sm" variant="figure" className="h-7 w-7 shrink-0">
            <img src={avatar} alt="" className="h-7 w-7 rounded-full border border-white/20 object-cover" />
        </BadgeAura>
    );
}

export default function BattleLobbyScreen({
    phase, socketReady, matchmakingWaitSeconds, battleAnalytics, battleAnalyticsError,
    battleAnalyticsLoading, setAnalyticsRefreshKey, showBattleHistory, setShowBattleHistory,
    streamSubjects, error, status, selectedSubject, subject, chapter, selectSubject,
    onBackToSubjects, selectPaper, selectedChapterSection, setSelectedChapterSection,
    setChapter, setStatus, setError, selectedPaper, isBanglaFirstPaper, visibleChapters,
    startRandomChapter, friendId, friendChallengeState, challengeFriend, friendInvite,
    friendInviteRemaining, cancelFriendChallenge, findOpponent, cancelSearch, ownPlayer, opponent
}) {
    const searching = phase === "searching";
    const starting = phase === "starting";
    const isChapterSelection = phase === "idle" && Boolean(selectedSubject);
    const estimatedWait = Math.max(1, Number(matchmakingWaitSeconds) || 20);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);

    useEffect(() => {
        if (!searching) {
            setElapsedSeconds(0);
            return undefined;
        }
        const startedAt = Date.now();
        const updateElapsed = () => setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
        updateElapsed();
        const interval = setInterval(updateElapsed, 250);
        return () => clearInterval(interval);
    }, [searching]);

    const matchmakingProgress = Math.min(95, Math.round((elapsedSeconds / estimatedWait) * 95));
    const summary = battleAnalytics?.summary;
    const battleStats = summary?.battleStats || {};
    const decidedBattles = (battleStats.wins || 0) + (battleStats.losses || 0) + (battleStats.draws || 0);
    const winRate = decidedBattles ? Math.round((battleStats.wins / decidedBattles) * 100) : 0;
    const accuracy = Math.max(0, Math.min(100, Number(battleStats.accuracy) || 0));
    const rankTopPercent = summary?.position && summary?.totalPlayers
        ? Math.max(1, Math.ceil((summary.position / summary.totalPlayers) * 100))
        : null;
    const rankProgress = rankTopPercent === null ? 0 : Math.max(3, 100 - rankTopPercent + 1);

    return (
        <main className="mx-auto max-w-6xl">
            {!isChapterSelection && (
                <header className="relative mb-3 flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-white/[.08] bg-gradient-to-br from-[#1c1d24] via-[#15171d] to-[#22171c] px-3.5 py-3.5 shadow-[0_12px_34px_rgba(0,0,0,.2)] sm:mb-5 sm:gap-5 sm:px-5 sm:py-4">
                    <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-rose-400 via-orange-400 to-rose-500" />
                    <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-40 w-40 rounded-full bg-rose-500/[.07] blur-3xl" />
                    <div className="relative flex min-w-0 items-center gap-3 sm:gap-4">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-rose-300/20 bg-gradient-to-br from-rose-400/15 to-orange-400/10 text-rose-200 shadow-[0_0_24px_rgba(244,63,94,.12)] sm:h-14 sm:w-14">
                            <Swords size={21} strokeWidth={1.8} className="sm:hidden" />
                            <Swords size={25} strokeWidth={1.8} className="hidden sm:block" />
                        </span>
                        <div className="min-w-0">
                            <div className="mb-0.5 text-[9px] font-bold uppercase tracking-[.2em] text-orange-200/75 sm:text-[10px]">লাইভ ব্যাটল · Khelba Arena</div>
                            <h1 className="truncate text-xl font-extrabold tracking-tight text-white sm:text-2xl md:text-3xl">ব্যাটল অ্যারেনা</h1>
                            <p className="mt-0.5 hidden text-xs text-zinc-400 sm:block sm:text-sm">বিষয় ও অধ্যায় বেছে নিয়ে প্রতিদ্বন্দ্বিতায় নামুন।</p>
                        </div>
                    </div>
                    <div className={`relative flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-medium sm:gap-2 sm:px-3.5 sm:py-2 sm:text-xs ${socketReady ? "border-emerald-400/20 bg-emerald-400/[.06] text-emerald-300" : "border-orange-400/20 bg-orange-400/[.06] text-orange-200"}`}>
                        <span className={`relative grid h-2 w-2 place-items-center rounded-full ${socketReady ? "bg-emerald-400" : "bg-orange-300"}`}>
                            <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-40 motion-reduce:animate-none" />
                        </span>
                        <span className="hidden sm:inline">{socketReady ? "সার্ভার সংযুক্ত" : "অ্যারেনা প্রস্তুত হচ্ছে"}</span>
                        <span className="sm:hidden">{socketReady ? "লাইভ" : "প্রস্তুত"}</span>
                    </div>
                </header>
            )}

            {phase === "idle" && !selectedSubject && (
                <section aria-labelledby="battle-analytics-title" className="battle-analytics-card relative mb-3 overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(125deg,#171820_4%,#1b1824_48%,#20151d_100%)] p-3.5 shadow-[0_18px_48px_rgba(0,0,0,.3)] sm:mb-5 sm:p-5">
                    <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-fuchsia-500/[.12] blur-3xl" />
                    <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 left-1/3 h-36 w-56 rounded-full bg-orange-500/[.07] blur-3xl" />
                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-rose-300/40 to-transparent" />
                    <div className="relative">
                        <div className="mb-3 flex items-center justify-between gap-3 sm:mb-4">
                            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-amber-200/20 bg-gradient-to-br from-amber-300/25 via-orange-400/15 to-rose-400/10 text-amber-100 shadow-[0_0_24px_rgba(251,191,36,.12)] sm:h-10 sm:w-10">
                                    <Trophy size={18} />
                                </span>
                                <div className="min-w-0">
                                    <h2 id="battle-analytics-title" className="truncate text-sm font-bold text-white sm:text-base">আপনার ব্যাটল অগ্রগতি</h2>
                                    <p className="mt-0.5 text-[10px] text-zinc-400 sm:text-xs">আপনার প্রতিটি লড়াই, এক নজরে</p>
                                </div>
                            </div>
                            <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-cyan-200/15 bg-gradient-to-r from-cyan-300/[.08] to-violet-300/[.08] px-2 py-1 text-[9px] font-semibold text-cyan-100 sm:px-2.5 sm:text-[10px]">
                                <span className="relative grid h-2 w-2 place-items-center rounded-full bg-cyan-300">
                                    <span className="absolute inset-0 animate-ping rounded-full bg-cyan-300/70 motion-reduce:animate-none" />
                                </span>
                                লাইভ রেকর্ড
                            </span>
                        </div>

                        {battleAnalyticsError ? (
                            <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300/15 bg-rose-400/[.06] px-3 py-2.5 text-xs text-rose-200">
                                <span>{battleAnalyticsError}</span>
                                <button type="button" onClick={() => setAnalyticsRefreshKey((key) => key + 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200/20 px-2.5 py-1.5 font-semibold hover:bg-rose-200/10">
                                    <RefreshCw size={13} /> আবার চেষ্টা করুন
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                    <div className="group relative overflow-hidden rounded-xl border border-rose-300/20 bg-gradient-to-br from-rose-500/[.20] via-rose-400/[.08] to-[#21171f] p-2.5 shadow-[inset_0_1px_rgba(255,255,255,.035)] transition duration-200 hover:-translate-y-0.5 hover:border-rose-200/35 sm:p-3.5">
                                        <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-7 h-16 w-16 rounded-full bg-rose-300/10 blur-xl" />
                                        <div className="relative flex items-center justify-between gap-1 text-[9px] font-medium text-rose-100/80 sm:text-xs">
                                            <span className="truncate">খেলা হয়েছে</span>
                                            <Swords size={14} className="shrink-0 text-rose-200/80" />
                                        </div>
                                        <div className="relative mt-2 text-xl font-black leading-none tracking-tight text-white sm:mt-3 sm:text-3xl">
                                            {battleAnalyticsLoading && !summary ? "—" : formatBanglaNumber(battleStats.totalBattles || 0)}
                                        </div>
                                        <div className="relative mt-1.5 text-[9px] text-rose-100/55 sm:text-[10px]">মোট ম্যাচ</div>
                                    </div>

                                    <div className="group relative overflow-hidden rounded-xl border border-amber-200/20 bg-gradient-to-br from-amber-400/[.20] via-orange-300/[.08] to-[#211d19] p-2.5 shadow-[inset_0_1px_rgba(255,255,255,.035)] transition duration-200 hover:-translate-y-0.5 hover:border-amber-100/35 sm:p-3.5">
                                        <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-7 h-16 w-16 rounded-full bg-amber-200/10 blur-xl" />
                                        <div className="relative flex items-center justify-between gap-1 text-[9px] font-medium text-amber-100/80 sm:text-xs">
                                            <span className="truncate">গ্লোবাল র‍্যাঙ্ক</span>
                                            <Crown size={14} className="shrink-0 text-amber-200" />
                                        </div>
                                        <div className="relative mt-2 text-xl font-black leading-none tracking-tight text-amber-50 sm:mt-3 sm:text-3xl">
                                            {battleAnalyticsLoading && !summary ? "—" : summary?.position ? `#${formatBanglaNumber(summary.position)}` : "—"}
                                        </div>
                                        <div className="relative mt-1.5 truncate text-[9px] text-amber-100/60 sm:text-[10px]">
                                            {rankTopPercent ? `সেরা ${formatBanglaNumber(rankTopPercent)}% · ${formatBanglaNumber(summary.totalPlayers)} জন` : "সব খেলোয়াড়ের মধ্যে"}
                                        </div>
                                        <div className="relative mt-2 h-1 overflow-hidden rounded-full bg-black/25">
                                            <div className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-300 transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${rankProgress}%` }} />
                                        </div>
                                    </div>

                                    <div className="group relative overflow-hidden rounded-xl border border-violet-300/20 bg-gradient-to-br from-violet-500/[.20] via-indigo-400/[.08] to-[#1b1924] p-2.5 shadow-[inset_0_1px_rgba(255,255,255,.035)] transition duration-200 hover:-translate-y-0.5 hover:border-violet-200/35 sm:p-3.5">
                                        <div aria-hidden="true" className="pointer-events-none absolute -right-5 -top-7 h-16 w-16 rounded-full bg-violet-300/10 blur-xl" />
                                        <div className="relative flex items-center justify-between gap-1 text-[9px] font-medium text-violet-100/80 sm:text-xs">
                                            <span className="truncate">ব্যাটল স্কোর</span>
                                            <Coins size={14} className="shrink-0 text-violet-200" />
                                        </div>
                                        <div className="relative mt-2 text-xl font-black leading-none tracking-tight text-white sm:mt-3 sm:text-3xl">
                                            {battleAnalyticsLoading && !summary ? "—" : formatBanglaNumber(summary?.battleScore || 0, true)}
                                        </div>
                                        <div className="relative mt-1.5 text-[9px] text-violet-100/55 sm:text-[10px]">বর্তমান পয়েন্ট</div>
                                    </div>
                                </div>

                                <div className="mt-2.5 grid grid-cols-3 gap-2 sm:mt-3 sm:gap-3">
                                    {[
                                        { label: "জয়", value: battleStats.wins || 0, tint: "emerald", icon: "🏆" },
                                        { label: "হার", value: battleStats.losses || 0, tint: "rose", icon: "⚔️" },
                                        { label: "ড্র", value: battleStats.draws || 0, tint: "sky", icon: "🤝" }
                                    ].map((item) => (
                                        <div key={item.label} className={`relative flex items-center justify-between overflow-hidden rounded-xl border px-2.5 py-2 sm:px-3.5 sm:py-3 ${item.tint === "emerald" ? "border-emerald-300/15 bg-gradient-to-r from-emerald-400/[.12] to-emerald-400/[.03]" : item.tint === "rose" ? "border-rose-300/15 bg-gradient-to-r from-rose-400/[.12] to-rose-400/[.03]" : "border-sky-300/15 bg-gradient-to-r from-sky-400/[.12] to-sky-400/[.03]"}`}>
                                            <div>
                                                <div className="text-[9px] font-medium text-zinc-400 sm:text-[10px]">{item.label}</div>
                                                <div className={`mt-0.5 text-base font-extrabold leading-none sm:text-xl ${item.tint === "emerald" ? "text-emerald-200" : item.tint === "rose" ? "text-rose-200" : "text-sky-200"}`}>
                                                    {battleAnalyticsLoading && !summary ? "—" : formatBanglaNumber(item.value)}
                                                </div>
                                            </div>
                                            <span aria-hidden="true" className="text-base opacity-80 sm:text-lg">{item.icon}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-2 grid gap-2 sm:mt-3 sm:grid-cols-2 sm:gap-3">
                                    {[
                                        { label: "সঠিক উত্তর", value: accuracy, note: `${formatBanglaNumber(battleStats.correctAnswers || 0)} / ${formatBanglaNumber(battleStats.answeredQuestions || 0)}টি উত্তর`, color: "from-fuchsia-400 to-pink-300", text: "text-fuchsia-100", icon: <Target size={14} /> },
                                        { label: "জয়ের হার", value: winRate, note: `${formatBanglaNumber(battleStats.wins || 0)}টি জয় · ${formatBanglaNumber(decidedBattles)}টি ফলাফল`, color: "from-cyan-300 to-blue-400", text: "text-cyan-100", icon: <TrendingUp size={14} /> }
                                    ].map((item) => (
                                        <div key={item.label} className="rounded-xl border border-white/[.07] bg-black/15 px-3 py-2.5 sm:px-3.5 sm:py-3">
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-300 sm:text-xs">
                                                    <span className={item.text}>{item.icon}</span>{item.label}
                                                </div>
                                                <strong className={`text-sm font-extrabold ${item.text}`}>
                                                    {battleAnalyticsLoading && !summary ? "—" : `${formatBanglaNumber(item.value)}%`}
                                                </strong>
                                            </div>
                                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[.07]">
                                                <div className={`h-full rounded-full bg-gradient-to-r ${item.color} transition-[width] duration-700 motion-reduce:transition-none`} style={{ width: `${battleAnalyticsLoading && !summary ? 0 : item.value}%` }} />
                                            </div>
                                            <div className="mt-1.5 text-[9px] text-zinc-500 sm:text-[10px]">{item.note}</div>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[.07] pt-2.5 sm:mt-3 sm:pt-3">
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-zinc-400 sm:text-xs">
                                        <span className="inline-flex items-center gap-1.5">
                                            <BookOpen size={12} className="text-sky-300" />{formatBanglaNumber(battleStats.answeredQuestions || 0)}টি উত্তর
                                        </span>
                                        <span className="inline-flex items-center gap-1.5">
                                            <Sparkles size={12} className="text-orange-300" />{formatBanglaNumber(summary?.currentStreak || 0)} টানা জয়
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        aria-expanded={showBattleHistory}
                                        onClick={() => setShowBattleHistory((visible) => !visible)}
                                        className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-rose-200/20 bg-gradient-to-r from-rose-400/[.12] to-orange-300/[.08] px-2.5 py-1.5 text-[10px] font-semibold text-rose-100 transition hover:border-rose-100/35 hover:from-rose-400/[.2] hover:to-orange-300/[.14] sm:text-xs"
                                    >
                                        <History size={13} />
                                        {showBattleHistory ? "ইতিহাস লুকান" : `শেষ ১০ ব্যাটল${battleAnalytics?.history?.length ? ` · ${formatBanglaNumber(battleAnalytics.history.length)}` : ""}`}
                                    </button>
                                </div>

                                {showBattleHistory && (
                                    <div className="battle-analytics-history mt-2 space-y-2 border-t border-white/[.07] pt-2 sm:mt-3 sm:pt-3">
                                        {battleAnalyticsLoading && !battleAnalytics ? (
                                            <div className="py-5 text-center text-xs text-zinc-400">ব্যাটল ইতিহাস লোড হচ্ছে…</div>
                                        ) : battleAnalytics?.history?.length ? (
                                            battleAnalytics.history.map((match) => {
                                                const resultStyle = match.outcome === "win"
                                                    ? "border-emerald-300/15 bg-emerald-300/[.06] text-emerald-200"
                                                    : match.outcome === "draw"
                                                        ? "border-sky-300/15 bg-sky-300/[.06] text-sky-200"
                                                        : "border-rose-300/15 bg-rose-300/[.06] text-rose-200";
                                                const resultLabel = match.outcome === "win" ? "জয়" : match.outcome === "draw" ? "ড্র" : "হার";
                                                const subjectName = streamSubjects.find((item) => item.papers.some((paper) => paper.code === match.subjectCode))?.name || match.subjectCode;
                                                const playedOn = formatBattleHistoryDate(match.playedAt);
                                                return (
                                                    <article key={match.battleId} className="flex flex-wrap items-center gap-2.5 rounded-xl border border-white/[.07] bg-black/10 p-2.5 sm:gap-3 sm:p-3">
                                                        <span className={`min-w-[34px] rounded-lg border px-1.5 py-1 text-center text-[10px] font-bold ${resultStyle}`}>{resultLabel}</span>
                                                        <div className="min-w-0 flex-1">
                                                            <div className="inline-flex max-w-full items-center gap-1 truncate text-xs font-semibold text-white sm:text-sm">
                                                                <AcademicLevelIcon user={match.opponent} />{match.opponent?.username || "প্রতিপক্ষ"}
                                                            </div>
                                                            <div className="mt-0.5 truncate text-[10px] text-zinc-400">
                                                                {subjectName} · অধ্যায় {formatBanglaNumber(match.chapter)}
                                                                {playedOn ? ` · ${playedOn}` : ""}
                                                            </div>
                                                        </div>
                                                        <div className="shrink-0 text-right">
                                                            <div className="text-xs font-bold text-white sm:text-sm">{formatBanglaNumber(match.ownScore)} <span className="font-normal text-zinc-500">-</span> {formatBanglaNumber(match.opponentScore)}</div>
                                                            <div className="mt-0.5 text-[9px] text-zinc-400 sm:text-[10px]">{formatBanglaNumber(match.accuracy || 0)}% সঠিক</div>
                                                        </div>
                                                    </article>
                                                );
                                            })
                                        ) : (
                                            <div className="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-xs text-zinc-400">এখনও কোনো ব্যাটল ইতিহাস নেই। প্রথম ব্যাটলটি শুরু করুন!</div>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </section>
            )}

            <section className="relative mx-auto mt-2 max-w-6xl overflow-hidden rounded-2xl border border-white/10 border-t-2 border-t-rose-500/70 bg-[#111318] p-3 shadow-[0_20px_50px_rgba(0,0,0,0.5)] sm:mt-6 sm:p-7 md:p-10">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(244,63,94,0.14),rgba(249,115,22,0.06),transparent_60%)]" />
                <div className={`relative z-10 ${phase === "idle" && selectedSubject ? "pb-32 sm:pb-24" : ""}`}>
                    {error && (
                        <div role="alert" className="mb-3 rounded-xl border border-rose-400/25 bg-rose-400/10 p-2.5 text-xs text-rose-200 sm:mb-5 sm:p-3 sm:text-sm">{error}</div>
                    )}

                    {searching && (
                        <div className="mx-auto flex min-h-[54vh] max-w-lg flex-col items-center justify-center py-8 text-center sm:min-h-[400px]">
                            <div className="relative mb-5 grid h-24 w-24 place-items-center sm:h-28 sm:w-28">
                                <span className="absolute inset-0 animate-ping rounded-full border border-rose-300/20 motion-reduce:animate-none" />
                                <span className="absolute inset-3 rounded-full border border-dashed border-orange-300/30 animate-[spin_16s_linear_infinite] motion-reduce:animate-none" />
                                <span className="grid h-16 w-16 place-items-center rounded-2xl border border-rose-200/25 bg-gradient-to-br from-rose-400/20 to-orange-400/10 text-rose-100 shadow-[0_0_36px_rgba(244,63,94,.18)] sm:h-[4.5rem] sm:w-[4.5rem]">
                                    <Swords size={28} />
                                </span>
                            </div>
                            <h2 className="text-xl font-extrabold text-white sm:text-2xl">
                                {socketReady ? "প্রতিপক্ষ খোঁজা হচ্ছে" : "অ্যারেনা প্রস্তুত হচ্ছে"}
                            </h2>
                            <p className="mt-2 max-w-[280px] truncate text-xs text-zinc-400 sm:text-sm">
                                {selectedSubject?.name} · অধ্যায় {formatBanglaNumber(Number(chapter))}
                            </p>
                            <div className="mt-5 w-full max-w-xs">
                                <div className="mb-2 flex items-center justify-between gap-3 text-[10px] text-zinc-400 sm:text-xs">
                                    <span>অপেক্ষা {formatBanglaNumber(elapsedSeconds + 1)} সেকেন্ড</span>
                                    <span>সাধারণত ~{formatBanglaNumber(estimatedWait)} সেকেন্ড</span>
                                </div>
                                <div
                                    role="progressbar"
                                    aria-label="প্রতিপক্ষ খোঁজার অগ্রগতি"
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={matchmakingProgress}
                                    className="h-2 overflow-hidden rounded-full bg-white/10"
                                >
                                    <div
                                        className="h-full rounded-full bg-gradient-to-r from-rose-400 via-orange-300 to-amber-200 transition-[width] duration-700 ease-out motion-reduce:transition-none"
                                        style={{ width: `${matchmakingProgress}%` }}
                                    />
                                </div>
                                <p className="mt-2 text-[10px] leading-relaxed text-zinc-500 sm:text-xs">এটি আনুমানিক সময়; প্রতিপক্ষ খুঁজতে আরও সময় লাগতে পারে।</p>
                            </div>
                            <button type="button" onClick={cancelSearch} className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-rose-300/25 bg-rose-400/[.08] px-5 text-sm font-semibold text-rose-100 transition hover:border-rose-200/40 hover:bg-rose-400/[.14] active:scale-[.98]">
                                <X size={15} /> বাতিল
                            </button>
                        </div>
                    )}

                    {starting && (
                        <div className="mx-auto flex min-h-[58vh] max-w-xl flex-col items-center justify-center py-6 text-center sm:min-h-[420px] sm:py-12">
                            <div className="mb-5 grid h-20 w-20 place-items-center rounded-full border border-emerald-400/25 bg-emerald-400/[.08] text-emerald-300 shadow-[0_0_45px_rgba(16,185,129,0.15)] sm:mb-6 sm:h-24 sm:w-24">
                                <Sparkles size={32} className="animate-pulse sm:h-9 sm:w-9" />
                            </div>
                            <div className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">প্রতিপক্ষ পাওয়া গেছে</div>
                            <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">অ্যারেনায় প্রবেশ করছেন</h2>
                            <p className="mt-3 px-2 text-xs text-zinc-400 sm:text-sm">প্রশ্ন আর রাউন্ড প্রস্তুত হচ্ছে—লড়াই শুরু হতে আর বেশি দেরি নেই।</p>
                            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-[#171a21] px-3 py-3 sm:mt-7 sm:gap-4 sm:px-5 sm:py-4">
                                <LobbyPlayerAvatar player={ownPlayer} />
                                <span className="inline-flex max-w-[90px] items-center gap-1 truncate text-xs font-semibold text-white sm:max-w-32 sm:text-sm">
                                    <AcademicLevelIcon user={ownPlayer} />{ownPlayer?.username || "আপনি"}
                                </span>
                                <span className="rounded-full bg-gradient-to-r from-rose-600/25 to-orange-500/25 px-2.5 py-1 text-[10px] font-black text-orange-200 sm:px-3 sm:text-xs">VS</span>
                                <LobbyPlayerAvatar player={opponent} />
                                <span className="inline-flex max-w-[90px] items-center gap-1 truncate text-xs font-semibold text-white sm:max-w-32 sm:text-sm">
                                    <AcademicLevelIcon user={opponent} />{opponent?.username || "প্রতিপক্ষ"}
                                </span>
                            </div>
                            <LoaderCircle size={22} className="mt-5 animate-spin text-orange-300 sm:mt-7" />
                            <button type="button" onClick={cancelSearch} className="mt-5 flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl border border-rose-300/30 bg-[#3b1420] px-5 py-3 text-sm font-semibold text-white transition active:scale-[0.98] hover:bg-[#511a2a] sm:mt-7 sm:w-auto sm:rounded-xl">
                                <X size={16} />ম্যাচ বাতিল করুন
                            </button>
                        </div>
                    )}

                    {phase === "idle" && !selectedSubject && (
                        <>
                            {streamSubjects.length > 0 ? (
                                <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
                                    {streamSubjects.map((item, index) => (
                                        <button
                                            key={item.code}
                                            type="button"
                                            onClick={() => selectSubject(item)}
                                            style={{
                                                "--battle-flame-duration": `${13 + (index % 4) * 2}s`,
                                                "--battle-flame-pulse": `${7 + (index % 3) * 1.5}s`,
                                                "--battle-aura-duration": `${8 + (index % 4) * 1.25}s`,
                                                "--battle-flame-delay": `${-index * 0.8}s`,
                                                "--battle-flame-start-angle": `${(index * 67) % 360}deg`
                                            }}
                                            className={`academy-subject-card academy-subject-card-${item.shortCode} battle-subject-flame group relative isolate flex min-h-[104px] cursor-pointer items-center overflow-hidden rounded-2xl border border-white/10 p-3.5 text-left text-white transition-all duration-200 active:scale-[0.97] active:brightness-110 hover:-translate-y-0.5 hover:border-rose-500/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400 sm:min-h-40 sm:p-6`}
                                        >
                                            <SubjectArtwork code={item.shortCode} variant="battle" />
                                            <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-br from-[#0a0b10]/75 via-[#0a0b10]/55 to-[#0a0b10]/75" />
                                            <span className="relative z-10 min-w-0 max-w-[78%] text-[15px] font-bold leading-snug text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)] sm:max-w-none sm:pr-16 sm:text-xl sm:font-bold md:text-2xl">
                                                {item.name}
                                            </span>
                                            <ArrowLeft className="absolute bottom-3 right-3 z-10 rotate-180 text-white/70 transition-transform group-hover:translate-x-1 group-hover:text-white sm:bottom-5 sm:right-5" size={18} />
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-xl border border-white/10 bg-white/[.03] p-8 text-center text-sm text-zinc-400">এই বিভাগে কোনো বিষয় পাওয়া যায়নি।</div>
                            )}
                        </>
                    )}

                    {phase === "idle" && selectedSubject && selectedPaper && (
                        <>
                            <div className="mb-3 space-y-2.5 sm:mb-0 sm:space-y-0 md:grid md:items-center md:gap-4 md:grid-cols-[1fr_auto_1fr]">
                                <button type="button" onClick={() => { onBackToSubjects(); setStatus(""); setError(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                                    className="flex w-fit items-center gap-1.5 rounded-xl bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-paper/85 transition-colors hover:bg-white/10 sm:gap-2 sm:rounded-lg sm:border sm:border-white/10 sm:bg-white/5 sm:px-3.5 sm:py-2 sm:font-medium sm:text-zinc-200"
                                >
                                    <ArrowLeft size={15} /> বিষয় পরিবর্তন
                                </button>
                                <div className="flex items-center justify-between gap-3 md:contents">
                                    <h2 className="text-left text-lg font-bold text-white sm:text-xl md:text-center">{selectedSubject.name}</h2>
                                    {selectedSubject.papers.length > 1 && (
                                        <div className="flex w-fit shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-[#171a21] p-1 sm:justify-self-start md:justify-self-end">
                                            {selectedSubject.papers.map((paper) => {
                                                const paperNumber = paper.paper;
                                                const active = paper?.code === subject;
                                                return (
                                                    <button key={paper.code} type="button" onClick={() => selectPaper(paper)}
                                                        className={`rounded-lg px-2.5 py-1.5 text-[11px] transition-all active:scale-95 sm:px-3 sm:py-2 sm:text-xs ${active ? "bg-gradient-to-r from-rose-700 to-orange-600 font-semibold text-white shadow-md" : "text-zinc-400 hover:text-white"}`}
                                                    >{paperNumber === 2 ? "২য় পত্র" : "১ম পত্র"}</button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {isBanglaFirstPaper && (
                                <section aria-label="বাংলা প্রথম পত্রের বিভাগ" className="mb-3 flex flex-wrap gap-2 sm:mb-6">
                                    {BANGLA_SECTIONS.map(({ id, name }) => {
                                        const active = selectedChapterSection === id;
                                        const sectionChapter = selectedPaper.chapterSections?.findIndex((section) => section === id) ?? -1;
                                        return (
                                            <button key={id} type="button" aria-pressed={active} disabled={sectionChapter < 0}
                                                onClick={() => {
                                                    if (sectionChapter < 0) return;
                                                    setSelectedChapterSection(id);
                                                    setChapter(String(selectedPaper.chapterNumbers[sectionChapter]));
                                                    setStatus(""); setError("");
                                                }}
                                                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 sm:px-4 sm:py-2 sm:text-sm ${active ? "border-sky-200/35 bg-sky-200/[.12] text-sky-50" : "border-white/10 text-white/65 hover:border-white/20 hover:text-white"}`}
                                            >{name}</button>
                                        );
                                    })}
                                </section>
                            )}

                            <div className="mb-3 grid grid-cols-1 gap-2 sm:mb-8 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
                                {visibleChapters.map(({ name, chapterNumber }) => {
                                    const active = Number(chapter) === chapterNumber;
                                    return (
                                        <button key={`${chapterNumber}-${name}`} type="button"
                                            onClick={() => { setChapter(String(chapterNumber)); setStatus(""); setError(""); }}
                                            aria-pressed={active}
                                            className={`flex min-h-[60px] items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left transition-all active:scale-[0.99] sm:block sm:min-h-24 sm:rounded-xl sm:px-5 sm:py-5 ${active ? "border-2 border-rose-400/70 bg-gradient-to-r from-rose-500/[0.18] to-orange-500/10 font-semibold text-white shadow-[0_0_20px_rgba(244,63,94,0.18)] sm:border-rose-400 sm:from-rose-500/20 sm:to-orange-500/15 sm:shadow-[0_0_24px_rgba(244,63,94,0.24)]" : "border border-white/10 bg-[#26262a] font-medium text-paper/85 hover:border-orange-300/40 hover:bg-[#1d212a] sm:bg-[#171a21] sm:text-zinc-200"}`}
                                        >
                                            <div className="min-w-0">
                                                <span className={`mb-0.5 block text-[11px] tracking-normal sm:mb-1 sm:text-xs sm:uppercase sm:tracking-[.14em] ${active ? "font-bold text-rose-300 sm:font-normal sm:text-orange-200" : "text-paper/45 sm:text-zinc-500"}`}>অধ্যায় {formatBanglaNumber(chapterNumber)}</span>
                                                <span className="block text-[15px] font-bold leading-snug sm:text-base sm:font-normal sm:leading-7 md:text-lg">{name}</span>
                                            </div>
                                            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs sm:hidden ${active ? "bg-rose-500 text-white" : "border border-white/20"}`}>{active && <Check size={12} />}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* ✅ FIX 3: Only show status box if status has actual content (not just whitespace) */}
                            {status?.trim() && (
                                <div role="status" className="mb-3 rounded-xl border border-orange-400/20 bg-orange-400/[.07] px-4 py-2.5 text-center text-sm text-orange-100 sm:mb-5 sm:py-3">{status}</div>
                            )}

                            <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-xl flex-wrap items-center justify-center gap-2 rounded-2xl border border-rose-500/25 bg-[#1e1e24]/95 p-2 shadow-[0_12px_42px_rgba(0,0,0,.55)] backdrop-blur-xl sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:right-auto sm:z-50 sm:mt-0 sm:w-max sm:max-w-[calc(100vw-2rem)] sm:-translate-x-1/2 sm:flex-wrap sm:items-center sm:justify-center sm:gap-3.5 sm:rounded-2xl sm:border sm:border-rose-500/25 sm:bg-[#1e1e24]/95 sm:p-2 sm:pt-2 sm:shadow-[0_12px_42px_rgba(0,0,0,.55)] sm:backdrop-blur-xl">
                                {!friendId && (
                                    <button type="button" onClick={startRandomChapter}
                                        // ✅ FIX 4: Use optional chaining to prevent crashes when selectedPaper is null
                                        disabled={phase !== "idle" || !selectedPaper?.chapterNumbers?.length}
                                        className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-violet-300/25 bg-gradient-to-r from-violet-500/15 to-indigo-500/15 px-2.5 text-xs font-semibold text-violet-100 shadow-[inset_0_1px_rgba(255,255,255,.06)] transition hover:border-violet-300/45 hover:from-violet-500/25 hover:to-indigo-500/25 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:h-12 sm:flex-none sm:gap-2 sm:px-5 sm:text-sm"
                                    >
                                        <Sparkles size={16} /> র‍্যান্ডম অধ্যায়
                                    </button>
                                )}

                                {friendId ? (
                                    <button type="button" onClick={() => void challengeFriend()}
                                        disabled={phase !== "idle" || !selectedPaper?.chapterNumbers?.length || friendChallengeState !== "idle"}
                                        className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-3 text-sm font-bold text-white shadow-[0_6px_20px_rgba(244,63,94,0.35)] transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-12 sm:flex-none sm:gap-2 sm:from-rose-700 sm:to-orange-600 sm:px-7 sm:py-3.5 sm:shadow-lg sm:shadow-rose-600/25 sm:hover:scale-[1.02] sm:hover:from-rose-600 sm:hover:to-orange-500"
                                    >
                                        <Swords size={17} />{friendChallengeState === "sending" ? "অনুরোধ পাঠানো হচ্ছে…" : friendChallengeState === "sent" ? "অনুরোধ পাঠানো হয়েছে" : "বন্ধুকে চ্যালেঞ্জ করুন"}
                                    </button>
                                ) : (
                                    <button type="button"
                                        onClick={() => void findOpponent()}
                                        disabled={phase !== "idle" || !selectedPaper?.chapterNumbers?.length || !subject}
                                        className="flex h-12 flex-[1.45] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-3 text-sm font-bold text-white shadow-[0_6px_20px_rgba(244,63,94,0.35)] transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-12 sm:flex-none sm:gap-2 sm:from-rose-700 sm:to-orange-600 sm:px-7 sm:py-3.5 sm:shadow-lg sm:shadow-rose-600/25 sm:hover:scale-[1.02] sm:hover:from-rose-600 sm:hover:to-orange-500"
                                    >
                                        <Swords size={17} /> প্রতিপক্ষ খুঁজুন
                                    </button>
                                )}
                            </div>

                            {friendChallengeState === "sent" && friendInvite && (
                                <div className="mt-3 flex w-full flex-col items-center gap-2 rounded-2xl border border-orange-500/25 bg-orange-500/[.05] px-3 py-2.5 sm:mt-4 sm:gap-3 sm:px-4 sm:py-4">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[11px] text-orange-300/80 sm:text-xs">বন্ধুর উত্তরের অপেক্ষায়</span>
                                        <span className="bangla-digits rounded-full bg-orange-500/20 px-2.5 py-1 text-xs font-bold text-orange-200 sm:px-3 sm:text-sm">
                                            {formatBanglaNumber(friendInviteRemaining)} সেকেন্ড
                                        </span>
                                    </div>
                                    <button type="button" onClick={cancelFriendChallenge} className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20">
                                        অনুরোধ বাতিল করুন
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </section>
        </main>
    );
}