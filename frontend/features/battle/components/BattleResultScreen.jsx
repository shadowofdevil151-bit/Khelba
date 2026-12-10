import { ArrowLeft, Check, Coins, Crown, Sparkles, Swords, Target, Trophy, UserPlus, X } from "lucide-react";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import AcademicLevelIcon from "@/features/academic/components/AcademicLevelIcon";
import BadgeAura from "@/components/BadgeAura";
import { getBadgePortraitUrl, getPlayerBadgeInfo } from "@/features/badges/aura/auraTypes";

export default function BattleResultScreen({
    error,
    final,
    friendRequestState,
    me,
    onChooseSubject,
    onNewBattle,
    onRequestFriend,
    opponent,
    opponentFriendRelation,
    ownPlayer,
    totalBattlePoints
}) {
    const result = final.playerResults?.[me] || {};
    const myScore = Number(final.scores?.[me] || 0);
    const rivalScore = Number(final.scores?.[opponent?.userId] || 0);
    const won = myScore > rivalScore;
    const draw = myScore === rivalScore;
    const accuracy = Math.max(0, Math.min(100, Number(result.accuracy || 0)));
    const earnedPoints = Number.isFinite(Number(result.matchPoints)) ? Number(result.matchPoints) : 0;
    const forfeitPenalty = Number.isFinite(Number(result.forfeitPenalty)) ? Number(result.forfeitPenalty) : 0;
    const netPoints = earnedPoints - forfeitPenalty;
    const relationStatus = opponentFriendRelation?.status;
    const iRequested = relationStatus === "requested" && String(opponentFriendRelation.requestedBy) === String(me);

    return <div className="mx-auto w-full max-w-5xl px-3 pb-24 pt-3 sm:px-6 sm:pb-8 sm:pt-6 lg:px-8">
        <div className="mb-3 flex items-center justify-between">
            <button className="flex items-center gap-1.5 rounded-xl bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-paper/85 transition-colors hover:bg-white/10 sm:gap-2 sm:border sm:border-white/10 sm:bg-[#14161b] sm:px-4 sm:py-2 sm:font-medium sm:text-zinc-300" onClick={onNewBattle}><ArrowLeft size={15}/> নতুন ব্যাটল</button>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-400 sm:px-3.5 sm:py-1.5 sm:text-xs">ম্যাচের ফলাফল</span>
        </div>
        <section aria-labelledby="battle-result-title" className="battle-result-screen relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#171820] via-[#111318] to-[#19151e] p-4 shadow-2xl sm:p-8 lg:p-10">
            <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,${won ? "rgba(16,185,129,0.24)" : draw ? "rgba(245,158,11,0.20)" : "rgba(99,102,241,0.20)"},transparent_72%)]`}/>
            <div className="relative text-center">
                <div className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl border shadow-[0_0_32px_rgba(244,63,94,0.16)] sm:h-16 sm:w-16 ${won ? "border-emerald-200/30 bg-gradient-to-br from-emerald-300/20 to-cyan-300/10 text-emerald-100" : draw ? "border-amber-200/30 bg-gradient-to-br from-amber-300/20 to-orange-300/10 text-amber-100" : "border-violet-200/30 bg-gradient-to-br from-violet-300/20 to-sky-300/10 text-violet-100"}`}>
                    {won ? <Trophy size={25}/> : draw ? <Swords size={24}/> : <Sparkles size={25}/>}
                </div>
                <h1 id="battle-result-title" className={`mx-auto mt-3 max-w-[280px] px-1 text-2xl font-black leading-tight sm:mt-4 sm:max-w-none sm:text-3xl md:text-4xl ${won ? "bg-gradient-to-r from-emerald-200 via-teal-100 to-cyan-200 bg-clip-text text-transparent" : draw ? "bg-gradient-to-r from-amber-200 via-orange-100 to-yellow-200 bg-clip-text text-transparent" : "bg-gradient-to-r from-violet-200 via-sky-100 to-cyan-200 bg-clip-text text-transparent"}`}>
                    {draw ? "দারুণ লড়াই!" : won ? "অসাধারণ জয়!" : "চমৎকার চেষ্টা!"}
                </h1>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-zinc-400 sm:text-sm">
                    {draw ? "দুজনের স্কোর সমান—আবার মুখোমুখি হবেন?" : won ? "প্রতিপক্ষকে হারিয়ে আপনি জিতেছেন।" : "এই ম্যাচ থেকে শিখে পরেরটিতে আরও এগিয়ে যান।"}
                </p>
            </div>
            {error && <div role="alert" className="relative mb-3 mt-3 rounded-xl border border-rose-400/25 bg-rose-400/10 p-2.5 text-xs text-rose-200 sm:mb-5 sm:p-3 sm:text-sm">{error}</div>}

            <div className="relative mt-3 grid grid-cols-2 gap-2 sm:mt-5 sm:gap-4">
                {[{ player: ownPlayer, score: myScore, own: true, winner: won }, { player: opponent, score: rivalScore, own: false, winner: !draw && !won }].map(({ player, score, own, winner }) => {
                    const avatar = getBadgePortraitUrl(player) || player?.avatar_url || player?.avatar?.url || player?.avatar || "";
                    const updatedPoints = totalBattlePoints?.[own ? me : player?.userId];
                    const hasUpdatedPoints = updatedPoints !== undefined
                        && updatedPoints !== null
                        && Number.isFinite(Number(updatedPoints));
                    return <div key={own ? "own" : "opponent"} className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center shadow-[0_14px_32px_rgba(0,0,0,.18)] sm:gap-2 sm:p-5 ${winner ? "border-amber-400/45 bg-gradient-to-br from-amber-400/[.13] via-[#17181e] to-[#15181e] shadow-[0_0_24px_rgba(245,158,11,0.12)]" : own ? "border-cyan-300/20 bg-gradient-to-br from-cyan-400/[.10] via-[#15181e] to-[#15181e]" : "border-rose-300/20 bg-gradient-to-br from-rose-400/[.10] via-[#15181e] to-[#15181e]"}`}>
                        <div className="relative">
                            <BadgeAura {...getPlayerBadgeInfo(player)} size="md" variant="figure" className="h-12 w-12 sm:h-16 sm:w-16">
                                <img src={avatar || "/avatar-placeholder.png"} alt="" className={`h-12 w-12 rounded-full border object-cover sm:h-16 sm:w-16 ${winner ? "border-amber-400/60 ring-2 ring-amber-400/30" : "border-white/15"}`}/>
                            </BadgeAura>
                            {winner && <Crown size={14} className="absolute -right-1 -top-1 text-amber-400 drop-shadow-[0_0_4px_rgba(245,158,11,0.7)]"/>}
                        </div>
                        <div className={`inline-flex max-w-full items-center gap-1 truncate text-xs font-bold sm:text-sm ${winner ? "text-amber-200" : "text-zinc-100"}`}><AcademicLevelIcon user={player} />{own ? ownPlayer?.username || "আপনি" : player?.username || "প্রতিপক্ষ"}</div>
                        <div className={`text-2xl font-black leading-none sm:text-3xl ${winner ? "text-amber-300" : "text-white"}`}>{formatBanglaNumber(score)}</div>
                        <div className={`text-[10px] sm:text-[11px] ${winner ? "text-amber-300/75" : "text-zinc-500"}`}>{winner ? "বিজয়ী · ম্যাচ স্কোর" : own ? "ম্যাচ স্কোর" : "প্রতিপক্ষ"}</div>
                        {hasUpdatedPoints && <div className="mt-1 flex items-center gap-1.5 rounded-full border border-cyan-200/15 bg-cyan-200/[.06] px-2.5 py-1 text-[10px] font-semibold text-cyan-100 sm:px-3 sm:text-xs">
                            <Coins size={12} className="text-amber-200"/>
                            মোট ব্যাটল পয়েন্ট · {formatBanglaNumber(Number(updatedPoints))}
                        </div>}
                        {!own && !player?.isBot && relationStatus !== "accepted" && (iRequested || friendRequestState === "sent")
                            ? <div className="mt-1 flex w-full items-center justify-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1.5 text-[11px] font-medium text-emerald-400 sm:mt-2 sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs"><Check size={12}/> রিকোয়েস্ট পাঠানো হয়েছে</div>
                            : !own && !player?.isBot && relationStatus === "requested" && !iRequested
                                ? <div className="mt-1 text-center text-[11px] text-amber-300 sm:mt-2 sm:text-xs">অনুরোধ এসেছে · নোটিফিকেশন থেকে গ্রহণ করুন</div>
                                : !own && !player?.isBot && relationStatus !== "accepted" && relationStatus !== "requested"
                                    ? <button type="button" onClick={onRequestFriend} disabled={friendRequestState === "sending"} className="mt-1 flex w-full items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[11px] font-medium text-zinc-200 transition-all hover:border-sky-500/40 hover:bg-sky-500/15 hover:text-sky-300 disabled:cursor-wait disabled:opacity-60 sm:mt-2 sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs"><UserPlus size={12}/>{friendRequestState === "sending" ? "পাঠানো হচ্ছে…" : "+ ফ্রেন্ড রিকোয়েস্ট"}</button>
                                    : null}
                    </div>;
                })}
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:mt-4 sm:gap-3 lg:grid-cols-4">
                <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.07] px-3 py-2.5 sm:gap-3 sm:px-3.5 sm:py-3">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-300 sm:h-10 sm:w-10"><Check size={16} className="sm:hidden"/><Check size={20} className="hidden sm:block"/></div>
                    <div className="min-w-0 flex-1"><div className="text-lg font-extrabold leading-none text-white sm:text-xl md:text-2xl">{formatBanglaNumber(result.correctAnswers ?? 0)}</div><div className="mt-1 truncate text-[10px] font-medium text-emerald-200/70 sm:text-xs">সঠিক</div></div>
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl border border-rose-500/25 bg-rose-500/[0.07] px-3 py-2.5 sm:gap-3 sm:px-3.5 sm:py-3">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-rose-500/15 text-rose-300 sm:h-10 sm:w-10"><X size={16} className="sm:hidden"/><X size={20} className="hidden sm:block"/></div>
                    <div className="min-w-0 flex-1"><div className="text-lg font-extrabold leading-none text-white sm:text-xl md:text-2xl">{formatBanglaNumber(result.wrongAnswers ?? 0)}</div><div className="mt-1 truncate text-[10px] font-medium text-rose-200/70 sm:text-xs">ভুল</div></div>
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl border border-cyan-500/25 bg-cyan-500/[0.07] px-3 py-2.5 sm:gap-3 sm:px-3.5 sm:py-3">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-cyan-500/15 text-cyan-300 sm:h-10 sm:w-10"><Target size={16} className="sm:hidden"/><Target size={20} className="hidden sm:block"/></div>
                    <div className="min-w-0 flex-1"><div className="text-lg font-extrabold leading-none text-cyan-200 sm:text-xl md:text-2xl">{formatBanglaNumber(accuracy)}%</div><div className="mt-1 truncate text-[10px] font-medium text-cyan-200/70 sm:text-xs">নির্ভুলতা</div></div>
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/[0.08] px-3 py-2.5 sm:gap-3 sm:px-3.5 sm:py-3">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-300 sm:h-10 sm:w-10"><Coins size={16} className="sm:hidden"/><Coins size={20} className="hidden sm:block"/></div>
                    <div className="min-w-0 flex-1">
                        <div className={`text-lg font-extrabold leading-none sm:text-xl md:text-2xl ${netPoints < 0 ? "text-rose-300" : "text-amber-300"}`}>{netPoints > 0 ? "+" : ""}{formatBanglaNumber(netPoints)}</div>
                        <div className="mt-1 truncate text-[10px] font-medium sm:text-xs">{forfeitPenalty > 0 ? <span className="text-rose-300">জরিমানা −{formatBanglaNumber(forfeitPenalty)}</span> : <span className="text-amber-200/70">পয়েন্ট</span>}</div>
                    </div>
                </div>
            </div>

            <div className="mt-3 space-y-2 sm:mt-5 sm:flex sm:justify-center sm:space-x-3 sm:space-y-0">
                <button type="button" onClick={onNewBattle} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 text-sm font-bold text-white shadow-[0_8px_24px_rgba(244,63,94,0.35)] transition-all active:scale-[0.98] hover:from-rose-600 hover:to-orange-600 sm:h-11 sm:w-auto sm:rounded-xl sm:from-rose-600 sm:to-red-600 sm:px-8 sm:py-3.5 sm:shadow-[0_8px_25px_rgba(225,29,72,0.3)] sm:hover:from-rose-500 sm:hover:to-red-500">আবার ব্যাটল খেলুন ⚔️</button>
                <button type="button" onClick={onChooseSubject} className="flex h-11 w-full items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-xs font-semibold text-paper/75 transition active:scale-[0.98] hover:bg-white/10 sm:hidden">অন্য বিষয় বেছে নিন</button>
            </div>
        </section>
    </div>;
}
