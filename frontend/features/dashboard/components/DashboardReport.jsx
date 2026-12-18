// features/dashboard/components/DashboardReport.jsx
"use client";
import { Activity, Swords, Target, Trophy } from "lucide-react";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { useAuth } from "@/hooks/useAuth";

function BattleMetric({ icon: Icon, label, value, detail, accent, progress = null, loading }) {
  const accents = {
    blue: {
      card: "border-sky-400/25 bg-gradient-to-br from-sky-500/[.15] via-sky-400/[.08] to-white/[.02]",
      icon: "border-sky-400/30 bg-gradient-to-br from-sky-400/20 to-cyan-400/10 text-sky-200 shadow-[0_0_12px_rgba(56,189,248,.25)]",
      value: "bg-gradient-to-br from-sky-200 to-cyan-100 bg-clip-text text-transparent",
      bar: "from-sky-400 via-cyan-300 to-blue-400",
      glow: "bg-sky-400/20"
    },
    emerald: {
      card: "border-emerald-400/25 bg-gradient-to-br from-emerald-500/[.15] via-emerald-400/[.08] to-white/[.02]",
      icon: "border-emerald-400/30 bg-gradient-to-br from-emerald-400/20 to-teal-400/10 text-emerald-200 shadow-[0_0_12px_rgba(52,211,153,.25)]",
      value: "bg-gradient-to-br from-emerald-200 to-teal-100 bg-clip-text text-transparent",
      bar: "from-emerald-400 via-teal-300 to-green-400",
      glow: "bg-emerald-400/20"
    },
    violet: {
      card: "border-violet-400/25 bg-gradient-to-br from-violet-500/[.15] via-violet-400/[.08] to-white/[.02]",
      icon: "border-violet-300/25 bg-gradient-to-br from-violet-400/20 to-fuchsia-400/10 text-violet-200 shadow-[0_0_12px_rgba(167,139,250,.25)]",
      value: "bg-gradient-to-br from-violet-200 to-fuchsia-100 bg-clip-text text-transparent",
      bar: "from-violet-400 via-fuchsia-300 to-purple-400",
      glow: "bg-violet-400/20"
    }
  };
  const tone = accents[accent] || accents.blue;
  return (
    <article className={`dashboard-report-stat group relative min-w-0 overflow-hidden rounded-xl border p-2 sm:p-2.5 ${tone.card} transition-all duration-300 hover:scale-[1.02] hover:shadow-lg`}>
      <div aria-hidden="true" className={`pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full blur-2xl ${tone.glow} opacity-60 group-hover:opacity-80 transition-opacity`} />
      <div className="relative flex items-center gap-1.5 sm:gap-2">
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg border sm:h-7 sm:w-7 ${tone.icon}`}>
          <Icon size={12} className="sm:hidden" />
          <Icon size={13} className="hidden sm:block" />
        </span>
        <span className="min-h-6 text-[10px] font-semibold leading-tight text-white/70 sm:text-xs">{label}</span>
      </div>
      <div className={`relative mt-1.5 text-lg font-black leading-none tabular-nums sm:mt-2 sm:text-2xl ${tone.value}`}>
        {loading ? "0" : value}
      </div>
      <p className="relative mt-1 min-h-6 break-words text-[9px] leading-tight text-white/50 sm:text-[10px]">
        {loading ? "0" : detail}
      </p>
      {progress !== null && (
        <div
          className="relative mt-1.5 h-1 overflow-hidden rounded-full bg-white/[.08]"
          role="progressbar"
          aria-label={label}
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`h-full rounded-full bg-gradient-to-r ${tone.bar} shadow-[0_0_8px_currentColor] transition-[width] duration-700`}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </article>
  );
}

export default function DashboardReport({ leaderboard = [], mine = null, profileStats = null, comparisonLoading = false, comparisonError = false, retryComparison }) {
  const { user } = useAuth();
  const isGuest = !user;
  const usingProfileStats = !mine?.battleStats && Boolean(profileStats);
  
  const battleStats = mine?.battleStats || (profileStats ? {
    totalBattles: profileStats.total_battles,
    wins: profileStats.wins,
    losses: profileStats.losses,
    draws: Math.max(0, Number(profileStats.total_battles || 0) - Number(profileStats.wins || 0) - Number(profileStats.losses || 0)),
    answeredQuestions: 0,
    correctAnswers: 0,
    accuracy: profileStats.accuracy
  } : null);

  const hasBattleStats = Boolean(battleStats);
  const totalBattles = Math.max(0, Number(battleStats?.totalBattles) || 0);
  const wins = Math.max(0, Number(battleStats?.wins) || 0);
  const losses = Math.max(0, Number(battleStats?.losses) || 0);
  const draws = Math.max(0, Number(battleStats?.draws) || 0);
  const answeredQuestions = Math.max(0, Number(battleStats?.answeredQuestions) || 0);
  const correctAnswers = Math.max(0, Number(battleStats?.correctAnswers) || 0);
  
  // ✅ FIX: Extract battle points directly from the leaderboard 'mine' object
  const battlePoints = Number(mine?.battleScore) || 0;

  const winRate = totalBattles ? Math.min(100, Math.round((wins / totalBattles) * 100)) : null;
  const answerAccuracy = answeredQuestions
    ? Math.min(100, Math.round((correctAnswers / answeredQuestions) * 100))
    : usingProfileStats && totalBattles
      ? Math.min(100, Math.max(0, Math.round(Number(battleStats?.accuracy) || 0)))
      : null;

  const mineId = String(user?._id || "");
  const topContainsMine = mineId && leaderboard.some((entry) => String(entry.userId) === mineId);
  
  const comparisons = leaderboard.map((entry) => ({
    id: String(entry.userId),
    label: entry.username,
    user: entry,
    score: Number(entry.battleScore) || 0,
    isMine: String(entry.userId) === mineId
  }));

  if (!topContainsMine) {
    if (user) {
      comparisons.push({
        id: mineId || "mine",
        label: "আপনি",
        user,
        score: Number(mine?.battleScore) || 0,
        isMine: true
      });
    } else {
      comparisons.push({
        id: "guest-you",
        label: "আপনি",
        user: null,
        score: 0,
        isMine: true
      });
    }
  }

  const maxScore = Math.max(1, ...comparisons.map((entry) => entry.score));
  const analyticsLoading = comparisonLoading;

  // ✅ FIX: Replaced broken 'stats?.battle' and 'stats?.academic' with correct variables
  const academic = profileStats || {};
  const mcq = academic.mcq || {};
  const cq = academic.cq || {};
  const battleTotal = totalBattles;
  const battleWins = wins;
  const battleProgress = battleTotal ? (battleWins / battleTotal) * 100 : 0;
  const mcqProgress = Number(mcq.completion_percentage || 0);
  const cqProgress = cq.total_unique_questions ? (cq.completed_unique_questions / cq.total_unique_questions) * 100 : 0;

  return (
    <section className="dashboard-report-card panel flex min-h-0 flex-1 flex-col overflow-hidden p-3 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
        <div className="min-w-0">
          <div className="eyebrow flex items-center gap-1.5 text-[10px] sm:text-xs">
            <Activity size={12} /> ব্যাটল অ্যানালিটিক্স
          </div>
          <h2 className="mt-0.5 text-lg font-bold text-white sm:text-2xl">তোমার ব্যাটল যাত্রা</h2>
          <p className="mt-0.5 text-[10px] text-white/60 sm:text-xs">প্রতিটি ম্যাচ তোমাকে আরও কৌশলী করে তুলছে।</p>
        </div>
      </header>

      <div className="mt-3 grid grid-cols-3 gap-1.5 sm:mt-4 sm:gap-2.5">
        <BattleMetric
          icon={Swords}
          label="ম্যাচ"
          value={hasBattleStats ? formatBanglaNumber(totalBattles) : "0"}
          detail={totalBattles
            ? `${formatBanglaNumber(wins)} জয় · ${formatBanglaNumber(losses)} হার`
            : "মোট ব্যাটল"}
          accent="blue"
          loading={analyticsLoading}
        />
        <BattleMetric
          icon={Trophy}
          label="জয়ের হার"
          value={winRate === null ? "0%" : `${formatBanglaNumber(winRate)}%`}
          detail={totalBattles ? "মোট ম্যাচের মধ্যে জয়" : "ম্যাচের মধ্যে জয়"}
          accent="emerald"
          progress={winRate || 0}
          loading={analyticsLoading}
        />
        <BattleMetric
          icon={Target}
          label="সঠিকতা"
          value={answerAccuracy === null ? "0%" : `${formatBanglaNumber(answerAccuracy)}%`}
          detail={answeredQuestions
            ? `${formatBanglaNumber(correctAnswers)} / ${formatBanglaNumber(answeredQuestions)} সঠিক`
            : usingProfileStats && totalBattles
              ? "ব্যাটলে সঠিক উত্তর"
              : "সঠিক উত্তর"}
          accent="violet"
          progress={answerAccuracy || 0}
          loading={analyticsLoading}
        />
      </div>

      {!analyticsLoading && comparisonError && !hasBattleStats && (
        <div role="status" className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200/15 bg-amber-200/[.04] px-2.5 py-1.5 text-xs text-amber-100/90 sm:mt-3 sm:px-3 sm:py-2 sm:text-sm">
          <span>ব্যাটল পরিসংখ্যান লোড করা যায়নি।</span>
          <button type="button" onClick={retryComparison} className="rounded-md px-1.5 py-0.5 font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white sm:px-2 sm:py-1">
            আবার চেষ্টা
          </button>
        </div>
      )}

      <div className="mt-3 flex min-h-0 flex-1 flex-col sm:mt-4">
        {comparisonLoading ? (
          <div className="grid min-h-32 flex-1 place-items-center text-sm text-white/65 sm:min-h-40 sm:text-base">
            ব্যাটল স্কোর তুলনা লোড হচ্ছে…
          </div>
        ) : comparisons.length ? (
          <>
            <div className="mb-2 flex items-center justify-between gap-2 text-xs text-white/70 sm:mb-3 sm:text-sm">
              <span className="flex items-center gap-1.5 sm:gap-2">
                <Trophy size={13} className="sm:hidden" />
                <Trophy size={14} className="hidden sm:block" />
                ব্যাটল পয়েন্ট
              </span>
              <span className="shrink-0 text-[10px] sm:text-xs">
                সর্বোচ্চ <span className="bangla-digits font-bold">{formatBanglaNumber(maxScore)}</span>
              </span>
            </div>
            <div
              className="dashboard-chart flex h-40 flex-col sm:h-52 lg:h-auto lg:min-h-48 lg:flex-1"
              role="img"
              aria-label="শীর্ষ খেলোয়াড়দের সঙ্গে তোমার ব্যাটল পয়েন্টের তুলনা"
            >
              <div className="relative min-h-0 flex-1 pl-6 sm:pl-8 lg:pl-11">
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-5 top-5 flex flex-col justify-between sm:bottom-6 sm:top-6">
                  {[100, 50, 0].map((tick) => (
                    <div key={tick} className="flex items-center gap-1.5 sm:gap-2">
                      <span className="bangla-digits w-5 text-right text-[9px] tabular-nums text-white/40 sm:w-8 sm:text-[10px] lg:w-10 lg:text-xs">
                        {tick === 0 ? "০" : tick === 50 ? "৫০%" : "১০০%"}
                      </span>
                      <span className="h-px flex-1 border-t border-dashed border-white/[.08]" />
                    </div>
                  ))}
                </div>
                <div
                  className="relative grid h-full items-stretch gap-1 pl-0.5 pr-0.5 sm:gap-2 lg:gap-3"
                  style={{ gridTemplateColumns: `repeat(${comparisons.length}, minmax(0, 1fr))` }}
                >
                  {comparisons.map((entry, index) => {
                    const height = Math.max(4, (entry.score / maxScore) * 100);
                    return (
                      <div
                        key={entry.id}
                        className="dashboard-chart-column flex min-w-0 flex-col items-center"
                        style={{ animationDelay: `${index * 80}ms` }}
                      >
                        <div className="relative mt-5 w-full flex-1 sm:mt-6">
                          <span
                            className={`absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap text-[10px] font-bold tabular-nums drop-shadow sm:text-xs lg:text-sm ${entry.isMine ? "text-emerald-100" : "text-white/90"}`}
                            style={{ bottom: `${height}%` }}
                          >
                            <span className="bangla-digits">{formatBanglaNumber(entry.score, true)}</span>
                          </span>
                          <div className="absolute inset-x-0.5 bottom-0 top-0 flex items-end justify-center sm:inset-x-1">
                            <div
                              className={`dashboard-chart-bar w-full max-w-6 rounded-t-md sm:max-w-8 lg:max-w-10 ${entry.isMine
                                ? "dashboard-chart-bar-mine bg-gradient-to-t from-blue-600 via-emerald-500 to-emerald-300 shadow-[0_0_12px_rgba(52,211,153,.4)]"
                                : "dashboard-chart-bar-leader bg-gradient-to-t from-amber-700 via-amber-500 to-amber-300 shadow-[0_0_12px_rgba(245,158,11,.3)]"
                                }`}
                              style={{ height: `${height}%`, animationDelay: `${index * 100}ms` }}
                            />
                          </div>
                        </div>
                        <div className="mt-1.5 flex flex-col items-center gap-0.5 sm:mt-2 sm:gap-1">
                          <span
                            className={`inline-flex max-w-full items-center gap-0.5 truncate text-center text-[9px] font-semibold sm:text-[10px] lg:text-xs ${entry.isMine ? "text-emerald-200" : "text-white/80"}`}
                            title={entry.isMine ? "আপনি" : entry.label}
                          >
                            <span className="truncate">
                              {entry.isMine ? "আপনি" : entry.label}
                            </span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {comparisonError && (
              <p role="status" className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-amber-100/90 sm:mt-2 sm:text-sm">
                <span>স্কোর তুলনা আসেনি।</span>
                <button type="button" onClick={retryComparison} className="underline underline-offset-4">
                  আবার চেষ্টা
                </button>
              </p>
            )}

            {/* ✅ FIXED: Updated AnalyticsPanel to use correct variables */}
            <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-3">
              <div className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-3xl border border-white/[.09] bg-gradient-to-br from-amber-500/[.13] via-[#191c23] to-[#191c23] p-4 shadow-[0_18px_42px_rgba(0,0,0,.24)] sm:p-5">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl bg-amber-400/[.17]" />
                <div className="relative flex min-w-0 items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-amber-300/25 bg-gradient-to-br from-amber-400/20 to-orange-400/10 text-amber-200 shadow-inner">
                    <Trophy size={20} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-bold text-white">ব্যাটল যাত্রা</h3>
                    <p className="mt-0.5 text-xs text-zinc-400">প্রতিটি ম্যাচ তোমাকে আরও কৌশলী করে তুলছে।</p>
                  </div>
                </div>
                <div className="relative mt-5 flex-1">
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-amber-300/15 bg-gradient-to-br from-amber-300/[.10] to-orange-400/[.035] p-3.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-amber-100/70">মোট ব্যাটল পয়েন্ট</p>
                      {/* ✅ FIXED: Use battlePoints instead of battle.battle_points */}
                      <p className="bangla-digits mt-1 text-3xl font-black tracking-tight text-white">
                        {formatBanglaNumber(battlePoints, true)}
                      </p>
                      <p className="mt-1 text-[10px] text-amber-100/55">
                        {formatBanglaNumber(battleTotal)}টি ম্যাচ খেলা হয়েছে
                      </p>
                    </div>
                    <div role="progressbar" aria-label="জয়ের হার" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(battleProgress)} className="grid h-[5.25rem] w-[5.25rem] shrink-0 place-items-center rounded-full p-[5px] shadow-[0_0_26px_rgba(255,255,255,.06)]" style={{ background: `conic-gradient(#fbbf24 ${battleProgress}%, rgba(255,255,255,.09) 0)` }}>
                      <div className="grid h-full w-full place-items-center rounded-full border border-white/[.06] bg-[#171920]">
                        <span className="bangla-digits text-base font-extrabold text-white">{formatBanglaNumber(Math.round(battleProgress))} <span className="text-[10px] text-zinc-400">%</span></span>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {/* ✅ FIXED: Use correct variables for wins/losses/draws */}
                    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-amber-300/10 bg-amber-200/[.045] p-3">
                      <div className="truncate text-[11px] font-medium text-amber-100/65">জয় · হার · ড্র</div>
                      <div className="bangla-digits mt-1 break-words text-lg font-extrabold leading-tight text-white">
                        {formatBanglaNumber(battleWins)} · {formatBanglaNumber(losses)} · {formatBanglaNumber(draws)}
                      </div>
                    </div>
                    {/* ✅ FIXED: Use battleStats.accuracy and correctAnswers */}
                    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-amber-300/10 bg-amber-200/[.045] p-3">
                      <div className="truncate text-[11px] font-medium text-amber-100/65">উত্তরের নির্ভুলতা</div>
                      <div className="bangla-digits mt-1 break-words text-lg font-extrabold leading-tight text-white">
                        {formatBanglaNumber(Math.round(battleStats?.accuracy || 0))}%
                      </div>
                      <div className="mt-1 break-words text-[10px] leading-4 text-zinc-400">
                        {formatBanglaNumber(correctAnswers)}টি সঠিক
                      </div>
                    </div>
                    {/* ✅ FIXED: Use mine?.currentStreak and mine?.longestStreak */}
                    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-amber-300/10 bg-amber-200/[.045] p-3">
                      <div className="truncate text-[11px] font-medium text-amber-100/65">বর্তমান স্ট্রিক</div>
                      <div className="bangla-digits mt-1 break-words text-lg font-extrabold leading-tight text-white">
                        {formatBanglaNumber(mine?.currentStreak || 0)} দিন
                      </div>
                    </div>
                    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-amber-300/10 bg-amber-200/[.045] p-3">
                      <div className="truncate text-[11px] font-medium text-amber-100/65">সেরা স্ট্রিক</div>
                      <div className="bangla-digits mt-1 break-words text-lg font-extrabold leading-tight text-white">
                        {formatBanglaNumber(mine?.longestStreak || 0)} দিন
                      </div>
                    </div>
                  </div>
                </div>
                <div className="relative mt-5 border-t border-white/[.07] pt-4">
                  <div className="mb-2 flex justify-between gap-3 text-xs text-amber-100/65">
                    <span>জয়ের হার</span>
                    <span className="bangla-digits shrink-0 font-bold text-white">{formatBanglaNumber(Math.round(battleProgress || 0))}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(battleProgress || 0)}>
                    <div className="h-full rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-rose-500 transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${battleProgress || 0}%` }} />
                  </div>
                </div>
              </div>

              {/* MCQ Panel */}
              <div className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-3xl border border-white/[.09] bg-gradient-to-br from-sky-500/[.12] via-[#191c23] to-[#191c23] p-4 shadow-[0_18px_42px_rgba(0,0,0,.24)] sm:p-5">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl bg-sky-400/[.16]" />
                <div className="relative flex min-w-0 items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-sky-300/25 bg-gradient-to-br from-sky-400/20 to-cyan-400/10 text-sky-200 shadow-inner">
                    <Swords size={20} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-bold text-white">MCQ অনুশীলন</h3>
                    <p className="mt-0.5 text-xs text-zinc-400">প্রশ্ন সমাধান ও উত্তরের নির্ভুলতা</p>
                  </div>
                </div>
                <div className="relative mt-5 flex-1">
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-sky-300/15 bg-gradient-to-br from-sky-300/[.10] to-indigo-400/[.035] p-3.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-sky-100/70">সম্পন্ন প্রশ্ন</p>
                      <p className="bangla-digits mt-1 text-3xl font-black tracking-tight text-white">{formatBanglaNumber(mcq.completed_questions || 0)}</p>
                      <p className="mt-1 text-[10px] text-sky-100/55">মোট {formatBanglaNumber(mcq.total_questions || 0)}টি প্রশ্ন</p>
                    </div>
                    <div role="progressbar" aria-label="MCQ সম্পন্নের হার" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(mcqProgress)} className="grid h-[5.25rem] w-[5.25rem] shrink-0 place-items-center rounded-full p-[5px] shadow-[0_0_26px_rgba(255,255,255,.06)]" style={{ background: `conic-gradient(#38bdf8 ${mcqProgress}%, rgba(255,255,255,.09) 0)` }}>
                      <div className="grid h-full w-full place-items-center rounded-full border border-white/[.06] bg-[#171920]">
                        <span className="bangla-digits text-base font-extrabold text-white">{formatBanglaNumber(Math.round(mcqProgress))} <span className="text-[10px] text-zinc-400">%</span></span>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-sky-300/10 bg-sky-200/[.045] p-3">
                      <div className="truncate text-[11px] font-medium text-sky-100/65">বাকি প্রশ্ন</div>
                      <div className="bangla-digits mt-1 break-words text-lg font-extrabold leading-tight text-white">{formatBanglaNumber(Math.max(0, Number(mcq.total_questions || 0) - Number(mcq.completed_questions || 0)))}</div>
                    </div>
                    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-sky-300/10 bg-sky-200/[.045] p-3">
                      <div className="truncate text-[11px] font-medium text-sky-100/65">সঠিক উত্তর</div>
                      <div className="bangla-digits mt-1 break-words text-lg font-extrabold leading-tight text-white">{formatBanglaNumber(mcq.total_right_answer || 0)}</div>
                    </div>
                    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-sky-300/10 bg-sky-200/[.045] p-3">
                      <div className="truncate text-[11px] font-medium text-sky-100/65">নির্ভুলতা</div>
                      <div className="bangla-digits mt-1 break-words text-lg font-extrabold leading-tight text-white">{formatBanglaNumber(Math.round(mcq.accuracy || 0))}%</div>
                    </div>
                    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-sky-300/10 bg-sky-200/[.045] p-3">
                      <div className="truncate text-[11px] font-medium text-sky-100/65">মোট চেষ্টা</div>
                      <div className="bangla-digits mt-1 break-words text-lg font-extrabold leading-tight text-white">{formatBanglaNumber(mcq.total_attempts || 0)}</div>
                    </div>
                  </div>
                </div>
                <div className="relative mt-5 border-t border-white/[.07] pt-4">
                  <div className="mb-2 flex justify-between gap-3 text-xs text-sky-100/65">
                    <span>অগ্রগতি</span>
                    <span className="bangla-digits shrink-0 font-bold text-white">{formatBanglaNumber(Math.round(mcqProgress || 0))}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(mcqProgress || 0)}>
                    <div className="h-full rounded-full bg-gradient-to-r from-sky-300 via-cyan-400 to-blue-500 transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${mcqProgress || 0}%` }} />
                  </div>
                </div>
              </div>

              {/* CQ Panel */}
              <div className="relative isolate flex min-w-0 flex-col overflow-hidden rounded-3xl border border-white/[.09] bg-gradient-to-br from-violet-500/[.13] via-[#191c23] to-[#191c23] p-4 shadow-[0_18px_42px_rgba(0,0,0,.24)] sm:p-5">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl bg-violet-400/[.17]" />
                <div className="relative flex min-w-0 items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-violet-300/25 bg-gradient-to-br from-violet-400/20 to-fuchsia-400/10 text-violet-200 shadow-inner">
                    <Target size={20} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-bold text-white">CQ অনুশীলন</h3>
                    <p className="mt-0.5 text-xs text-zinc-400">ইউনিক CQ ও অধ্যায় সম্পন্নের হিসাব</p>
                  </div>
                </div>
                <div className="relative mt-5 flex-1">
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-violet-300/15 bg-gradient-to-br from-violet-300/[.11] to-fuchsia-400/[.035] p-3.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-violet-100/70">সম্পন্ন ইউনিক CQ</p>
                      <p className="bangla-digits mt-1 text-3xl font-black tracking-tight text-white">{formatBanglaNumber(cq.completed_unique_questions || 0)}</p>
                      <p className="mt-1 text-[10px] text-violet-100/55">মোট {formatBanglaNumber(cq.total_unique_questions || 0)}টি CQ</p>
                    </div>
                    <div role="progressbar" aria-label="CQ সম্পন্নের হার" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(cqProgress)} className="grid h-[5.25rem] w-[5.25rem] shrink-0 place-items-center rounded-full p-[5px] shadow-[0_0_26px_rgba(255,255,255,.06)]" style={{ background: `conic-gradient(#a78bfa ${cqProgress}%, rgba(255,255,255,.09) 0)` }}>
                      <div className="grid h-full w-full place-items-center rounded-full border border-white/[.06] bg-[#171920]">
                        <span className="bangla-digits text-base font-extrabold text-white">{formatBanglaNumber(Math.round(cqProgress))} <span className="text-[10px] text-zinc-400">%</span></span>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-violet-300/10 bg-violet-200/[.045] p-3">
                      <div className="truncate text-[11px] font-medium text-violet-100/65">বাকি CQ</div>
                      <div className="bangla-digits mt-1 break-words text-lg font-extrabold leading-tight text-white">{formatBanglaNumber(Math.max(0, Number(cq.total_unique_questions || 0) - Number(cq.completed_unique_questions || 0)))}</div>
                    </div>
                    <div className="relative min-w-0 overflow-hidden rounded-2xl border border-violet-300/10 bg-violet-200/[.045] p-3">
                      <div className="truncate text-[11px] font-medium text-violet-100/65">সম্পন্ন অধ্যায়</div>
                      <div className="bangla-digits mt-1 break-words text-lg font-extrabold leading-tight text-white">{formatBanglaNumber(cq.completed_chapters_count || 0)} / {formatBanglaNumber(cq.total_chapters_count || 0)}</div>
                      <div className="mt-1 break-words text-[10px] leading-4 text-zinc-400">মোট অধ্যায়</div>
                    </div>
                  </div>
                </div>
                <div className="relative mt-5 border-t border-white/[.07] pt-4">
                  <div className="mb-2 flex justify-between gap-3 text-xs text-violet-100/65">
                    <span>অগ্রগতি</span>
                    <span className="bangla-digits shrink-0 font-bold text-white">{formatBanglaNumber(Math.round(cqProgress || 0))}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(cqProgress || 0)}>
                    <div className="h-full rounded-full bg-gradient-to-r from-violet-300 via-fuchsia-400 to-purple-500 transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${cqProgress || 0}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="grid min-h-32 flex-1 place-items-center text-sm text-white/75 sm:min-h-40 sm:text-base">
            <div className="text-center">
              {comparisonError ? (
                <>
                  <p>স্কোর তুলনা লোড করা যায়নি।</p>
                  <button type="button" onClick={retryComparison} className="mt-1.5 text-xs font-medium text-blue-200 underline underline-offset-4 sm:mt-2 sm:text-sm">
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