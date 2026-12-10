
"use client";

import { Activity, Swords, Target, Trophy } from "lucide-react";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { useAuth } from "@/hooks/useAuth";

function BattleMetric({
    icon: Icon,
    label,
    value,
    detail,
    accent,
    progress = null,
    loading
}) {
    const accents = {
        blue: {
            card: "border-sky-300/15 bg-gradient-to-br from-sky-500/[.1] to-white/[.015]",
            icon: "border-sky-300/20 bg-sky-300/10 text-sky-200",
            value: "text-sky-100",
            bar: "from-sky-400 to-cyan-300"
        },
        emerald: {
            card: "border-emerald-300/15 bg-gradient-to-br from-emerald-500/[.1] to-white/[.015]",
            icon: "border-emerald-300/20 bg-emerald-300/10 text-emerald-200",
            value: "text-emerald-100",
            bar: "from-emerald-400 to-teal-300"
        },
        violet: {
            card: "border-violet-300/15 bg-gradient-to-br from-violet-500/[.1] to-white/[.015]",
            icon: "border-violet-300/20 bg-violet-300/10 text-violet-200",
            value: "text-violet-100",
            bar: "from-violet-400 to-fuchsia-300"
        }
    };

    const tone = accents[accent] || accents.blue;

    return (
        <article
            className={`dashboard-report-stat w-full min-w-0 max-w-full overflow-hidden rounded-2xl border p-2.5 sm:p-4 ${tone.card}`}
        >
            <div className="flex min-w-0 flex-col items-start gap-1.5 sm:flex-row sm:items-center">
                <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg border sm:h-7 sm:w-7 ${tone.icon}`}
                >
                    <Icon size={13} />
                </span>

                <span className="min-w-0 min-h-7 break-words text-[10px] font-medium leading-4 text-white/65 sm:min-h-0 sm:text-sm">
                    {label}
                </span>
            </div>

            <div
                className={`bangla-digits mt-2 min-w-0 max-w-full break-all text-xl font-extrabold leading-tight tabular-nums sm:mt-3 sm:text-3xl ${tone.value}`}
            >
                {loading ? "…" : value}
            </div>

            <p className="mt-1.5 min-h-8 min-w-0 break-words text-[9px] leading-relaxed text-white/50 sm:min-h-10 sm:text-xs">
                {loading ? "পরিসংখ্যান লোড হচ্ছে…" : detail}
            </p>

            {progress !== null && (
                <div
                    className="mt-1.5 h-1.5 w-full min-w-0 overflow-hidden rounded-full bg-white/[.08]"
                    role="progressbar"
                    aria-label={label}
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <div
                        className={`h-full rounded-full bg-gradient-to-r ${tone.bar} transition-[width] duration-700`}
                        style={{ width: `${progress}%` }}
                    />
                </div>
            )}
        </article>
    );
}

export default function DashboardReport({
    leaderboard = [],
    mine = null,
    profileStats = null,
    comparisonLoading = false,
    comparisonError = false,
    retryComparison
}) {
    const { user } = useAuth();

    const usingProfileStats = !mine?.battleStats && Boolean(profileStats);

    const battleStats = mine?.battleStats || (profileStats ? {
        totalBattles: profileStats.total_battles,
        wins: profileStats.wins,
        losses: profileStats.losses,
        draws: Math.max(
            0,
            Number(profileStats.total_battles || 0) -
            Number(profileStats.wins || 0) -
            Number(profileStats.losses || 0)
        ),
        answeredQuestions: 0,
        correctAnswers: 0,
        accuracy: profileStats.accuracy
    } : null);

    const hasBattleStats = Boolean(battleStats);

    const totalBattles = Math.max(
        0,
        Number(battleStats?.totalBattles) || 0
    );

    const wins = Math.max(0, Number(battleStats?.wins) || 0);
    const losses = Math.max(0, Number(battleStats?.losses) || 0);
    const answeredQuestions = Math.max(
        0,
        Number(battleStats?.answeredQuestions) || 0
    );

    const correctAnswers = Math.max(
        0,
        Number(battleStats?.correctAnswers) || 0
    );

    const winRate = totalBattles
        ? Math.min(100, Math.round((wins / totalBattles) * 100))
        : null;

    const answerAccuracy = answeredQuestions
        ? Math.min(100, Math.round((correctAnswers / answeredQuestions) * 100))
        : usingProfileStats && totalBattles
            ? Math.min(
                100,
                Math.max(0, Math.round(Number(battleStats?.accuracy) || 0))
            )
            : null;

    const mineId = String(user?._id || "");

    const topContainsMine = mineId && leaderboard.some(
        (entry) => String(entry.userId) === mineId
    );

    const comparisons = leaderboard.map((entry) => ({
        id: String(entry.userId),
        label: entry.username,
        score: Number(entry.battleScore) || 0,
        isMine: String(entry.userId) === mineId
    }));

    if (mine && !topContainsMine) {
        comparisons.push({
            id: mineId || "mine",
            label: "আপনি",
            score: Number(mine.battleScore) || 0,
            isMine: true
        });
    }

    const maxScore = Math.max(
        1,
        ...comparisons.map((entry) => entry.score)
    );

    const analyticsLoading = comparisonLoading;

    // Allow chart columns enough space without expanding the dashboard.
    const chartMinWidth = Math.max(
        220,
        comparisons.length * 64 + 44
    );

    return (
        <section className="dashboard-report-card panel flex w-full min-w-0 max-w-full min-h-0 flex-1 flex-col overflow-hidden p-4 sm:p-6">

            {/* Header */}
            <header className="flex w-full min-w-0 flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="eyebrow flex min-w-0 items-center gap-2">
                        <Activity size={14} />
                        ব্যাটল অ্যানালিটিক্স
                    </div>

                    <h2 className="mt-1 break-words text-xl font-semibold text-white sm:text-3xl">
                        তোমার ব্যাটল যাত্রা
                    </h2>

                    <p className="mt-1 break-words text-xs text-white/60 sm:text-sm">
                        প্রতিটি ম্যাচ তোমাকে আরও কৌশলী করে তুলছে।
                    </p>
                </div>
            </header>

            {/* Battle statistics */}
            <div className="mt-4 grid w-full min-w-0 grid-cols-3 gap-2 sm:mt-5 sm:gap-3">
                <BattleMetric
                    icon={Swords}
                    label="ম্যাচ"
                    value={hasBattleStats ? formatBanglaNumber(totalBattles) : "—"}
                    detail={
                        totalBattles
                            ? `${formatBanglaNumber(wins)} জয় · ${formatBanglaNumber(losses)} হার`
                            : "মোট ব্যাটল"
                    }
                    accent="blue"
                    loading={analyticsLoading}
                />

                <BattleMetric
                    icon={Trophy}
                    label="জয়ের হার"
                    value={winRate === null ? "—" : `${formatBanglaNumber(winRate)}%`}
                    detail={
                        totalBattles
                            ? "মোট ম্যাচের মধ্যে জয়"
                            : "ম্যাচের মধ্যে জয়"
                    }
                    accent="emerald"
                    progress={winRate}
                    loading={analyticsLoading}
                />

                <BattleMetric
                    icon={Target}
                    label="সঠিকতা"
                    value={
                        answerAccuracy === null
                            ? "—"
                            : `${formatBanglaNumber(answerAccuracy)}%`
                    }
                    detail={
                        answeredQuestions
                            ? `${formatBanglaNumber(correctAnswers)} / ${formatBanglaNumber(answeredQuestions)} সঠিক`
                            : usingProfileStats && totalBattles
                                ? "ব্যাটলে সঠিক উত্তর"
                                : "সঠিক উত্তর"
                    }
                    accent="violet"
                    progress={answerAccuracy}
                    loading={analyticsLoading}
                />
            </div>

            {/* Statistics error */}
            {!analyticsLoading && comparisonError && !hasBattleStats && (
                <div
                    role="status"
                    className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/15 bg-amber-200/[.04] px-3 py-2 text-sm text-amber-100/90"
                >
                    <span className="min-w-0">
                        ব্যাটল পরিসংখ্যান লোড করা যায়নি।
                    </span>

                    <button
                        type="button"
                        onClick={retryComparison}
                        className="shrink-0 rounded-lg px-2 py-1 font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white"
                    >
                        আবার চেষ্টা
                    </button>
                </div>
            )}

            {/* Leaderboard comparison */}
            <div className="mt-4 flex w-full min-w-0 min-h-0 flex-1 flex-col">
                {comparisonLoading ? (
                    <div className="grid min-h-40 min-w-0 flex-1 place-items-center text-center text-base text-white/65">
                        ব্যাটল স্কোর তুলনা লোড হচ্ছে…
                    </div>
                ) : comparisons.length ? (
                    <>
                        <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-3 text-sm text-white/70 sm:text-base">
                            <span className="flex min-w-0 items-center gap-2">
                                <Trophy size={16} className="shrink-0" />
                                ব্যাটল পয়েন্ট
                            </span>

                            <span className="shrink-0">
                                সর্বোচ্চ{" "}
                                <span className="bangla-digits">
                                    {formatBanglaNumber(maxScore)}
                                </span>
                            </span>
                        </div>

                        {/* Horizontally scrollable chart */}
                        <div
                            className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain"
                            role="region"
                            aria-label="ব্যাটল পয়েন্ট চার্ট"
                            tabIndex={0}
                        >
                            <div
                                className="dashboard-chart flex h-48 w-full flex-col sm:h-[240px] lg:h-auto lg:min-h-[240px]"
                                role="img"
                                aria-label="শীর্ষ খেলোয়াড়দের সঙ্গে তোমার ব্যাটল পয়েন্টের তুলনা"
                                style={{ minWidth: `${chartMinWidth}px` }}
                            >
                                <div className="relative min-h-0 min-w-0 flex-1 pl-8 sm:pl-11">

                                    {/* Chart grid lines */}
                                    <div
                                        aria-hidden="true"
                                        className="pointer-events-none absolute inset-x-0 bottom-7 top-7 flex flex-col justify-between"
                                    >
                                        {[100, 50, 0].map((tick) => (
                                            <div
                                                key={tick}
                                                className="flex items-center gap-2"
                                            >
                                                <span className="bangla-digits w-7 shrink-0 text-right text-[11px] tabular-nums text-white/50 sm:w-10 sm:text-sm">
                                                    {tick === 0
                                                        ? "০"
                                                        : tick === 50
                                                            ? "৫০%"
                                                            : "১০০%"}
                                                </span>

                                                <span className="h-px min-w-0 flex-1 border-t border-dashed border-white/10" />
                                            </div>
                                        ))}
                                    </div>

                                    {/* Chart bars */}
                                    <div
                                        className="relative grid h-full w-full min-w-0 items-stretch gap-2 pl-1 pr-1 sm:gap-4"
                                        style={{
                                            gridTemplateColumns: `repeat(${comparisons.length}, minmax(0, 1fr))`
                                        }}
                                    >
                                        {comparisons.map((entry, index) => {
                                            const height = Math.max(
                                                4,
                                                (entry.score / maxScore) * 100
                                            );

                                            return (
                                                <div
                                                    key={entry.id}
                                                    className="dashboard-chart-column flex min-w-0 flex-col items-center"
                                                    style={{
                                                        animationDelay: `${index * 100}ms`
                                                    }}
                                                >
                                                    <div className="relative mt-7 min-w-0 w-full flex-1">

                                                        {/* Score label */}
                                                        <span
                                                            className={`absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold leading-none tabular-nums drop-shadow sm:text-lg ${
                                                                entry.isMine
                                                                    ? "text-emerald-50"
                                                                    : "text-white"
                                                            }`}
                                                            style={{
                                                                bottom: `${height}%`
                                                            }}
                                                        >
                                                            <span className="bangla-digits">
                                                                {formatBanglaNumber(entry.score)}
                                                            </span>
                                                        </span>

                                                        {/* Bar */}
                                                        <div className="absolute inset-x-1 bottom-0 top-0 flex items-end justify-center">
                                                            <div
                                                                className={`dashboard-chart-bar w-full max-w-9 rounded-t-lg sm:max-w-12 ${
                                                                    entry.isMine
                                                                        ? "dashboard-chart-bar-mine bg-gradient-to-t from-[#2563eb] to-[#22c55e]"
                                                                        : "dashboard-chart-bar-leader bg-gradient-to-t from-amber-600 to-amber-300"
                                                                }`}
                                                                style={{
                                                                    height: `${height}%`,
                                                                    animationDelay: `${index * 120}ms`
                                                                }}
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Player name */}
                                                    <span
                                                        className={`mt-2 block w-full min-w-0 truncate text-center text-xs sm:text-base ${
                                                            entry.isMine
                                                                ? "font-semibold text-blue-100"
                                                                : "text-white/90"
                                                        }`}
                                                        title={entry.isMine ? "আপনি" : entry.label}
                                                    >
                                                        {entry.isMine ? "আপনি" : entry.label}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {comparisonError && (
                            <p
                                role="status"
                                className="mt-2 flex min-w-0 flex-wrap items-center gap-2 text-sm text-amber-100/90"
                            >
                                <span>স্কোর তুলনা আসেনি।</span>

                                <button
                                    type="button"
                                    onClick={retryComparison}
                                    className="underline underline-offset-4"
                                >
                                    আবার চেষ্টা
                                </button>
                            </p>
                        )}
                    </>
                ) : (
                    <div className="grid min-h-40 min-w-0 flex-1 place-items-center text-base text-white/75">
                        <div className="min-w-0 max-w-full text-center">
                            {comparisonError ? (
                                <>
                                    <p className="break-words">
                                        স্কোর তুলনা লোড করা যায়নি।
                                    </p>

                                    <button
                                        type="button"
                                        onClick={retryComparison}
                                        className="mt-2 text-sm font-medium text-blue-200 underline underline-offset-4"
                                    >
                                        আবার চেষ্টা
                                    </button>
                                </>
                            ) : (
                                "তুলনার জন্য এখনো কোনো স্কোর পাওয়া যায়নি।"
                            )}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
