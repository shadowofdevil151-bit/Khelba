import Link from "next/link";
import { Crown, Sparkles, Trophy, UserRound } from "lucide-react";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";

const podium = [
    { label: "চ্যাম্পিয়ন", tone: "bg-amber-400/10 text-amber-300" },
    { label: "রানার-আপ", tone: "bg-slate-300/10 text-slate-200" },
    { label: "তৃতীয় স্থান", tone: "bg-orange-400/10 text-orange-300" }
];

function Avatar({ entry }) {
    return <div className="dashboard-leaderboard-avatar grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full border border-white/10 bg-white/[.06] text-xs font-semibold text-white/85 transition-transform duration-200 sm:h-10 sm:w-10 sm:text-sm">
        {entry.avatarUrl ? <img src={entry.avatarUrl} alt="" className="h-full w-full object-cover"/> : entry.username?.slice(0, 1)?.toUpperCase() || <UserRound size={15}/>}
    </div>;
}

function PersonalRankCard({ mine, error, onRetry }) {
    const position = mine?.position;
    const totalPlayers = mine?.totalPlayers;
    const hasRank = Number.isSafeInteger(position) && position > 0 &&
        Number.isSafeInteger(totalPlayers) && totalPlayers > 0;
    const topPercent = hasRank
        ? Math.min(100, Math.max(1, Math.ceil((position / totalPlayers) * 100)))
        : 0;
    const progress = hasRank
        ? Math.min(100, Math.max(1, ((totalPlayers - position + 1) / totalPlayers) * 100))
        : 0;

    return <article className="relative isolate overflow-hidden rounded-2xl border border-indigo-200/15 bg-gradient-to-br from-indigo-400/[.13] via-slate-900/80 to-emerald-400/[.08] p-4 sm:p-5">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 -z-10 h-40 w-40 rounded-full bg-indigo-400/15 blur-3xl"/>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 -z-10 h-36 w-36 rounded-full bg-emerald-400/10 blur-3xl"/>
        <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-indigo-200/15 bg-indigo-300/10 text-indigo-100">
                    <Sparkles size={19}/>
                </span>
                <div className="min-w-0">
                    <p className="text-sm font-bold text-white sm:text-base">সবার মাঝে তোমার অবস্থান</p>
                    <p className="mt-0.5 text-[11px] text-white/55 sm:text-xs">সক্রিয় খেলোয়াড়দের মধ্যে</p>
                </div>
            </div>
            {hasRank && <span className="shrink-0 rounded-full border border-indigo-200/15 bg-white/[.05] px-2.5 py-1 text-[10px] font-semibold text-indigo-100 sm:text-xs">
                শীর্ষ {formatBanglaNumber(topPercent)}%
            </span>}
        </div>

        {hasRank ? <>
            <div className="relative mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="bangla-digits text-4xl font-black leading-none tracking-tight text-white sm:text-5xl">
                    #{formatBanglaNumber(position)}
                </span>
                <span className="bangla-digits text-sm font-medium text-white/55 sm:text-base">
                    / {formatBanglaNumber(totalPlayers)} জন
                </span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[.09]" role="progressbar" aria-label="গ্লোবাল র‍্যাঙ্ক" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-gradient-to-r from-indigo-300 via-sky-300 to-emerald-300 transition-[width] duration-700" style={{ width: `${progress}%` }}/>
            </div>
            <p className="mt-3 text-xs leading-5 text-white/65 sm:text-sm">
                {position === 1
                    ? "দারুণ! তুমি এখন সবার আগে—এই ধারাটা ধরে রাখো।"
                    : "প্রতিটি ব্যাটল তোমাকে আরও ওপরে ওঠার সুযোগ দিচ্ছে।"}
            </p>
        </> : <div className="mt-4 rounded-xl border border-white/[.07] bg-white/[.035] p-3 text-xs leading-5 text-white/65">
            <p>{error ? "তোমার র‍্যাঙ্ক লোড করা যায়নি।" : "তোমার র‍্যাঙ্ক এখনো পাওয়া যাচ্ছে না।"}</p>
            {error && <button type="button" onClick={onRetry} className="mt-2 font-semibold text-indigo-200 underline underline-offset-4">আবার চেষ্টা</button>}
        </div>}
    </article>;
}

export default function DashboardLeaderboard({ entries = [], mine = null, loading = false, error = false, onRetry }) {
    return <section className="dashboard-leaderboard panel flex min-h-0 flex-1 flex-col overflow-hidden p-0">
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-white/10 px-4 py-4 sm:px-5 sm:py-5">
            <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/[.06] text-blue-300"><Trophy size={20}/></div>
                <div><div className="eyebrow text-sm">গ্লোবাল র‍্যাঙ্কিং</div><h2 className="mt-0.5 text-xl font-bold text-white sm:text-2xl">সেরা খেলোয়াড়</h2></div>
            </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? <div className="grid min-h-40 place-items-center text-sm text-paper/55">লিডারবোর্ড লোড হচ্ছে…</div> : entries.length ? entries.map((entry, index) => {
                const award = podium[index];
                return <Link
                        key={entry.userId}
                        href={`/profile/${encodeURIComponent(entry.userId)}`}
                        className="dashboard-leaderboard-row group flex items-center gap-2.5 border-b border-white/[.07] px-3 py-2.5 transition-[background-color,transform] duration-200 hover:translate-x-1 hover:bg-white/[.04] sm:gap-3 sm:px-5 sm:py-3.5"
                        style={{ animationDelay: `${index * 70}ms` }}
                        aria-label={`${entry.username}-এর প্রোফাইল দেখুন`}
                    >
                        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold sm:h-9 sm:w-9 sm:rounded-xl sm:text-sm ${award ? award.tone : "bg-white/[.04] text-paper/45"}`}>
                            {award
                                ? <Crown size={index === 0 ? 17 : 15} fill="currentColor" strokeWidth={1.8}/>
                                : <span className="bangla-digits">#{formatBanglaNumber(entry.position)}</span>}
                        </span>
                        <Avatar entry={entry}/>
                        <span className={`min-w-0 flex-1 truncate text-sm font-medium transition-colors group-hover:text-white sm:text-base ${index === 0 ? "text-white" : "text-paper/85"}`}>
                            {entry.username}
                            {award && <span className={`ml-1.5 inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold tracking-wide align-middle sm:ml-2 sm:text-[10px] ${award.tone}`}>
                                {award.label}
                            </span>}
                        </span>
                        <span className="whitespace-nowrap text-right font-semibold text-white/85">
                            <span className="bangla-digits text-sm sm:text-base">{formatBanglaNumber(entry.battleScore)}</span> <span className="text-[10px] font-bold tracking-widest text-paper/50 sm:text-[11px]">পয়েন্ট</span>
                        </span>
                </Link>;
            }) : <div className="grid min-h-40 flex-1 place-items-center px-6 py-10 text-center">
                <div><Trophy size={32} className="mx-auto mb-3 text-paper/35"/><p className="text-sm font-medium text-paper/65">{error ? "লিডারবোর্ডের তথ্য পাওয়া যাচ্ছে না।" : "এই মুহূর্তে লিডারবোর্ডের তথ্য পাওয়া যাচ্ছে না।"}</p>{error && <button type="button" onClick={onRetry} className="mt-3 text-sm text-blue-200 underline">আবার চেষ্টা</button>}</div>
            </div>}
            {!loading && (entries.length > 0 || mine?.position) && <div className="px-3 py-4 sm:px-5 sm:py-5">
                <PersonalRankCard mine={mine} error={error} onRetry={onRetry}/>
            </div>}
        </div>
    </section>;
}