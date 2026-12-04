import Link from "next/link";
import { Crown, Trophy, UserRound } from "lucide-react";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import BadgeAura from "@/components/BadgeAura";
import { getPlayerBadgeInfo } from "@/features/badges/aura/auraTypes";

const podium = [
    { label: "চ্যাম্পিয়ন", tone: "bg-amber-400/10 text-amber-300" },
    { label: "রানার-আপ", tone: "bg-slate-300/10 text-slate-200" },
    { label: "তৃতীয় স্থান", tone: "bg-orange-400/10 text-orange-300" }
];

function Avatar({ entry }) {
    return <BadgeAura {...getPlayerBadgeInfo(entry)} size="sm" className="h-8 w-8 shrink-0 sm:h-10 sm:w-10">
        <div className="dashboard-leaderboard-avatar grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full border border-white/10 bg-white/[.06] text-xs font-semibold text-white/85 transition-transform duration-200 sm:h-10 sm:w-10 sm:text-sm">
            {entry.avatarUrl ? <img src={entry.avatarUrl} alt="" className="h-full w-full object-cover"/> : entry.username?.slice(0, 1)?.toUpperCase() || <UserRound size={15}/>}
        </div>
    </BadgeAura>;
}

export default function DashboardLeaderboard({ entries = [], mine = null, currentUser = null, loading = false, error = false, onRetry }) {
    const currentUserId = String(currentUser?._id || "");
    const userIsListed = currentUserId && entries.some((entry) => String(entry.userId) === currentUserId);
    const personalEntry = currentUserId && !userIsListed &&
        Number.isSafeInteger(mine?.position) && mine.position > 0
        ? {
            userId: currentUserId || "mine",
            username: currentUser?.username || "তুমি",
            avatarUrl: currentUser?.avatar?.url || null,
            badge: mine?.badge || currentUser?.badge || null,
            badgeInfo: mine?.badgeInfo || currentUser?.badgeInfo,
            auraEnabled: mine?.auraEnabled ?? currentUser?.auraEnabled,
            battleScore: Number(mine.battleScore) || 0,
            position: mine.position,
            isMine: true
        }
        : null;
    const rows = personalEntry ? [...entries, personalEntry] : entries.map((entry) => ({
        ...entry,
        isMine: currentUserId && String(entry.userId) === currentUserId
    }));

    return <section className="dashboard-leaderboard panel flex min-h-0 flex-1 flex-col overflow-hidden p-0">
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-white/10 px-4 py-4 sm:px-5 sm:py-5">
            <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/[.06] text-blue-300"><Trophy size={20}/></div>
                <div><div className="eyebrow text-sm">গ্লোবাল র‍্যাঙ্কিং</div><h2 className="mt-0.5 text-xl font-bold text-white sm:text-2xl">সেরা খেলোয়াড়</h2></div>
            </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? <div className="grid min-h-40 place-items-center text-sm text-paper/55">লিডারবোর্ড লোড হচ্ছে…</div> : rows.length ? <div className="divide-y divide-white/[.07]">
                {rows.map((entry, index) => {
                    const award = !entry.isMine ? podium[index] : null;
                    return <Link
                        key={`${entry.userId}-${entry.isMine ? "mine" : "leader"}`}
                        href={`/profile/${encodeURIComponent(entry.userId)}`}
                        className={`dashboard-leaderboard-row group flex items-center gap-2.5 border-b border-white/[.07] px-3 py-2.5 transition-[background-color,transform] duration-200 hover:translate-x-1 sm:gap-3 sm:px-5 sm:py-3.5 ${entry.isMine ? "bg-emerald-300/[.09] ring-1 ring-inset ring-emerald-200/20" : "hover:bg-white/[.04]"}`}
                        style={{ animationDelay: `${index * 70}ms` }}
                        aria-label={entry.isMine ? "তোমার লিডারবোর্ড অবস্থান" : `${entry.username}-এর প্রোফাইল দেখুন`}
                    >
                        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold sm:h-9 sm:w-9 sm:rounded-xl sm:text-sm ${award ? award.tone : entry.isMine ? "bg-emerald-300/15 text-emerald-100" : "bg-white/[.04] text-paper/45"}`}>
                            {award
                                ? <Crown size={index === 0 ? 17 : 15} fill="currentColor" strokeWidth={1.8}/>
                                : <span className="bangla-digits">#{formatBanglaNumber(entry.position)}</span>}
                        </span>
                        <Avatar entry={entry}/>
                        <span className={`min-w-0 flex-1 truncate text-sm font-medium transition-colors group-hover:text-white sm:text-base ${entry.isMine ? "text-emerald-50" : index === 0 ? "text-white" : "text-paper/85"}`}>
                            {entry.username}
                            {award && <span className={`ml-1.5 inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold tracking-wide align-middle sm:ml-2 sm:text-[10px] ${award.tone}`}>
                                {award.label}
                            </span>}
                            {entry.isMine && <span className="ml-1.5 inline-block rounded-full bg-emerald-300/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-100/85 align-middle sm:ml-2 sm:text-[10px]">তুমি</span>}
                        </span>
                        <span className="whitespace-nowrap text-right font-semibold text-white/85">
                            <span className="bangla-digits text-sm sm:text-base">{formatBanglaNumber(entry.battleScore)}</span> <span className="text-[10px] font-bold tracking-widest text-paper/50 sm:text-[11px]">পয়েন্ট</span>
                        </span>
                    </Link>;
                })}
            </div> : <div className="grid min-h-40 flex-1 place-items-center px-6 py-10 text-center">
                <div><Trophy size={32} className="mx-auto mb-3 text-paper/35"/><p className="text-sm font-medium text-paper/65">{error ? "লিডারবোর্ডের তথ্য পাওয়া যাচ্ছে না।" : "এই মুহূর্তে লিডারবোর্ডের তথ্য পাওয়া যাচ্ছে না।"}</p>{error && <button type="button" onClick={onRetry} className="mt-3 text-sm text-blue-200 underline">আবার চেষ্টা</button>}</div>
            </div>}
        </div>
    </section>;
}