import { BookOpen, LoaderCircle } from "lucide-react";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import UserAvatar from "@/components/UserAvatar";
import { getPlayerBadgeInfo } from "@/features/badges/aura/auraTypes";
import AcademicLevelIcon from "@/features/academic/components/AcademicLevelIcon";

export default function BattleIntroScreen({ ownPlayer, ownAvatar, opponent, opponentAvatar, selectedSubject, chapter }) {
    const ownInfo = getPlayerBadgeInfo(ownPlayer);
    const oppInfo = getPlayerBadgeInfo(opponent);
    
    const normalizedOwnPlayer = { ...ownPlayer, auraEnabled: ownInfo.auraEnabled, badge: ownInfo.badge, avatar: { url: ownAvatar } };
    const normalizedOpponent = { ...opponent, auraEnabled: oppInfo.auraEnabled, badge: oppInfo.badge, avatar: { url: opponentAvatar } };

    return <main className="battle-focus-screen relative grid min-h-[100dvh] w-full place-items-center overflow-hidden px-4 py-[max(2rem,env(safe-area-inset-top))]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <span className="absolute left-1/2 top-1/2 h-[min(90vw,34rem)] w-[min(90vw,34rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-rose-200/[.06]"/>
            <span className="absolute left-1/2 top-1/2 h-[min(70vw,26rem)] w-[min(70vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-orange-200/[.08] animate-[spin_32s_linear_infinite] motion-reduce:animate-none"/>
            <span className="absolute left-[12%] top-[24%] h-2 w-2 rounded-full bg-cyan-200/60 shadow-[0_0_18px_rgba(103,232,249,.7)]"/>
            <span className="absolute bottom-[22%] right-[14%] h-2.5 w-2.5 rounded-full bg-orange-200/60 shadow-[0_0_18px_rgba(253,186,116,.7)]"/>
        </div>
        <section aria-labelledby="battle-intro-title" className="relative w-full max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200/20 bg-emerald-300/[.07] px-3 py-1.5 text-[10px] font-bold tracking-wide text-emerald-100 sm:mb-7 sm:px-4 sm:text-xs">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300 motion-reduce:animate-none"/>
                প্রতিপক্ষ পাওয়া গেছে
            </div>
            <h1 id="battle-intro-title" className="mb-6 text-xl font-extrabold text-white sm:mb-8 sm:text-3xl">অ্যারেনায় মুখোমুখি</h1>
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-5">
                <div className="battle-intro-player min-w-0 rounded-2xl border border-cyan-200/20 bg-gradient-to-br from-cyan-400/[.13] via-sky-400/[.06] to-[#151923] p-3 shadow-[0_12px_42px_rgba(34,211,238,.08)] sm:rounded-3xl sm:p-6">
                    
                    <div className="flex justify-center">
                        {/* Removed border and shadow from className */}
                        <UserAvatar 
                            user={normalizedOwnPlayer} 
                            size="lg" 
                            variant="figure" 
                            containerClassName="h-20 w-20 sm:h-32 sm:w-32"
                        />
                    </div>
                    
                    <div className="mt-2 inline-flex max-w-full items-center gap-1 truncate text-xs font-bold text-white sm:mt-4 sm:text-lg"><AcademicLevelIcon user={ownPlayer} />{ownPlayer?.username || "আপনি"}</div>
                    <div className="mt-1 text-[9px] font-semibold uppercase tracking-[.16em] text-cyan-100/55 sm:text-[10px]">আপনি</div>
                </div>
                <div className="battle-intro-vs grid h-12 w-12 place-items-center rounded-full border border-rose-200/30 bg-gradient-to-br from-rose-400/25 to-orange-400/20 text-xs font-black text-white shadow-[0_0_34px_rgba(244,63,94,.22)] sm:h-16 sm:w-16 sm:text-base">VS</div>
                <div className="battle-intro-player battle-intro-player-delay min-w-0 rounded-2xl border border-rose-200/20 bg-gradient-to-br from-rose-400/[.13] via-orange-400/[.06] to-[#1d171a] p-3 shadow-[0_12px_42px_rgba(244,63,94,.08)] sm:rounded-3xl sm:p-6">
                    
                    <div className="flex justify-center">
                        {/* Removed border and shadow from className */}
                        <UserAvatar 
                            user={normalizedOpponent} 
                            size="lg" 
                            variant="figure" 
                            containerClassName="h-20 w-20 sm:h-32 sm:w-32"
                        />
                    </div>
                    
                    <div className="mt-2 inline-flex max-w-full items-center gap-1 truncate text-xs font-bold text-white sm:mt-4 sm:text-lg"><AcademicLevelIcon user={opponent} />{opponent?.username || "প্রতিপক্ষ"}</div>
                    <div className="mt-1 text-[9px] font-semibold uppercase tracking-[.16em] text-rose-100/55 sm:text-[10px]">প্রতিপক্ষ</div>
                </div>
            </div>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/[.08] bg-white/[.035] px-3 py-1.5 text-[10px] text-zinc-300 sm:mt-7 sm:px-4 sm:py-2 sm:text-xs">
                <BookOpen size={13} className="text-amber-200"/>
                <span className="max-w-[42vw] truncate">{selectedSubject?.name || "ব্যাটল"}</span>
                <span className="text-white/25">·</span>
                অধ্যায় {formatBanglaNumber(Number(chapter))}
            </div>
            <div className="mt-5 flex items-center justify-center gap-2 text-[10px] text-zinc-500 sm:mt-7 sm:text-xs">
                <LoaderCircle size={14} className="animate-spin text-orange-200 motion-reduce:animate-none"/>
                প্রশ্ন প্রস্তুত হচ্ছে
            </div>
        </section>
    </main>;
}