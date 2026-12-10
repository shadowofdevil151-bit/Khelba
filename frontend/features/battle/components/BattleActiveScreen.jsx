import { MessageCircle, Send, Wifi, X } from "lucide-react";
import LoadingState from "@/components/LoadingState";
import { McqPrompt, McqOptionBody } from "@/features/academy/components/McqQuestionContent";
import { chatMessageKey } from "@/features/battle/utils/chatMessages";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import UserAvatar from "@/components/UserAvatar";
import { getPlayerBadgeInfo } from "@/features/badges/aura/auraTypes"; // ADDED
import AcademicLevelIcon from "@/features/academic/components/AcademicLevelIcon";

const ANSWERS = ["ক", "খ", "গ", "ঘ"];
const QUICK_PHRASES = ["👋 হ্যালো!", "🔥 দারুণ খেলেছ!", "😅 কঠিন প্রশ্ন!", "⚡ দ্রুত উত্তর দাও!", "🤝 গুড গেম!"];

export default function BattleActiveScreen({
    answerState, chatMessageRef, chatSending, chatText, config, disconnected, error,
    isChatOpen, isQuitConfirmOpen, isTimeUp, me, messages, opponent, ownPlayer,
    opponentAnswerTone, opponentAnswerLabel, opponentAvatar, opponentScore, ownAnswerTone,
    ownAnswerLabel, ownAvatar, ownScore, phaseStatus, question, questionIndex, selected,
    setChatText, setIsChatOpen, setIsQuitConfirmOpen, setUnreadMessages, sendChat,
    submitAnswer, timeLimit, timerBarDesktopRef, timerBarMobileRef, timerTextDesktopRef,
    timerTextMobileRef, unreadMessages, quit
}) {
    // NORMALIZE DATA so UserAvatar knows if the setting is on
    const ownInfo = getPlayerBadgeInfo(ownPlayer);
    const oppInfo = getPlayerBadgeInfo(opponent);
    
    const normalizedOwnPlayer = { ...ownPlayer, auraEnabled: ownInfo.auraEnabled, badge: ownInfo.badge, avatar: { url: ownAvatar } };
    const normalizedOpponent = { ...opponent, auraEnabled: oppInfo.auraEnabled, badge: oppInfo.badge, avatar: { url: opponentAvatar } };

    return <div className="battle-focus-screen flex min-h-[100dvh] w-full flex-col px-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] pt-[calc(.5rem+env(safe-area-inset-top))] sm:px-8 sm:py-6 lg:px-12">
        <div className="sticky top-0 z-30 -mx-3 mb-2 flex flex-col gap-2 border-b border-white/[.07] bg-[#101219]/95 px-3 pb-2.5 pt-1 backdrop-blur-xl md:hidden">
            <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                    <div className="text-[9px] font-semibold uppercase tracking-[.15em] text-zinc-500">প্রশ্ন</div>
                    <div className="text-xs font-bold text-white">{formatBanglaNumber(questionIndex + 1)} <span className="text-zinc-500">/ ১০</span></div>
                </div>
                <div className="flex items-center gap-1.5">
                    <span ref={timerTextMobileRef} className="battle-timer-readout rounded-xl border border-cyan-200/15 bg-cyan-200/[.07] px-2.5 py-1 text-xs font-extrabold tabular-nums">{formatBanglaNumber(Math.ceil(timeLimit))} সে</span>
                    <button type="button" onClick={() => { setIsChatOpen((old) => !old); setUnreadMessages(0); }} className="relative grid h-8 w-8 place-items-center rounded-xl border border-white/10 bg-white/[.05] text-zinc-300 active:scale-95" aria-label="চ্যাট খুলুন">
                        <MessageCircle size={15}/>
                        {!isChatOpen && unreadMessages > 0 && <span className="bangla-digits absolute -right-1 -top-1 grid h-3.5 min-w-[14px] place-items-center rounded-full bg-sky-500 px-0.5 text-[9px] font-bold text-white">{formatBanglaNumber(unreadMessages)}</span>}
                    </button>
                    <button type="button" onClick={() => setIsQuitConfirmOpen(true)} className="rounded-xl border border-rose-300/20 bg-rose-400/[.08] px-2.5 py-1.5 text-[10px] font-semibold text-rose-100 active:scale-95">ছাড়ুন</button>
                </div>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[.07]" aria-hidden="true">
                <div key={`mobile-timer-${questionIndex}`} ref={timerBarMobileRef} className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400" style={{ width: "100%" }}/>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
                <div className={`flex min-w-0 items-center justify-between gap-1.5 rounded-xl border px-2 py-1.5 transition-colors duration-200 ${ownAnswerTone}`}>
                    <div className="flex min-w-0 items-center gap-1.5">
                        <UserAvatar 
                            user={normalizedOwnPlayer} 
                            size="sm" 
                            variant="figure" 
                            containerClassName="h-9 w-9 shrink-0" 
                        />
                        <div className="min-w-0">
                            <span className="inline-flex max-w-full items-center gap-1 truncate text-[10px] font-semibold text-white"><AcademicLevelIcon user={ownPlayer} />{ownPlayer?.username || "আপনি"}</span>
                            <span className="bangla-digits block text-[9px] font-bold text-cyan-100">{formatBanglaNumber(ownScore)} পয়েন্ট</span>
                        </div>
                    </div>
                    {ownAnswerLabel && <span className={`shrink-0 text-[8px] font-bold ${ownAnswerLabel === "সঠিক" ? "text-emerald-200" : "text-rose-200"}`}>{ownAnswerLabel}</span>}
                </div>
                <div className={`flex min-w-0 items-center justify-between gap-1.5 rounded-xl border px-2 py-1.5 transition-colors duration-200 ${opponentAnswerTone}`}>
                    <div className="flex min-w-0 items-center gap-1.5">
                        <UserAvatar 
                            user={normalizedOpponent} 
                            size="sm" 
                            variant="figure" 
                            containerClassName="h-9 w-9 shrink-0" 
                        />
                        <div className="min-w-0">
                            <span className="inline-flex max-w-full items-center gap-1 truncate text-[10px] font-semibold text-white"><AcademicLevelIcon user={opponent} />{opponent?.username || "প্রতিপক্ষ"}</span>
                            <span className="bangla-digits block text-[9px] font-bold text-cyan-100">{formatBanglaNumber(opponentScore)} পয়েন্ট</span>
                        </div>
                    </div>
                    {opponentAnswerLabel && <span className={`shrink-0 text-[8px] font-bold ${opponentAnswerLabel === "সঠিক" ? "text-emerald-200" : "text-rose-200"}`}>{opponentAnswerLabel}</span>}
                </div>
            </div>
        </div>

        <div className="sticky top-0 z-30 mx-auto hidden w-full max-w-5xl items-center gap-4 rounded-2xl border border-white/[.08] bg-[#101219]/95 px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,.2)] backdrop-blur-xl md:flex sm:gap-5">
            <button type="button" onClick={() => setIsQuitConfirmOpen(true)} className="shrink-0 rounded-xl border border-rose-300/20 bg-rose-400/[.07] px-3.5 py-2 text-xs font-semibold text-rose-100 transition-colors hover:bg-rose-400/[.14] sm:text-sm">ব্যাটল ছাড়ুন</button>
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="shrink-0 text-[10px] font-semibold text-zinc-400 sm:text-xs">
                    <span className="block text-zinc-500">প্রশ্ন</span>
                    <span className="text-white">{formatBanglaNumber(questionIndex + 1)} <span className="text-zinc-500">/ ১০</span></span>
                </div>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[.07]">
                    <div key={`desktop-timer-${questionIndex}`} ref={timerBarDesktopRef} className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400" style={{ width: "100%" }}/>
                </div>
                <span ref={timerTextDesktopRef} className="battle-timer-readout shrink-0 rounded-xl border border-cyan-200/15 bg-cyan-200/[.07] px-3 py-2 text-xs font-extrabold tabular-nums sm:text-sm">{formatBanglaNumber(Math.ceil(timeLimit))} সেকেন্ড</span>
            </div>
        </div>

        {error && <div className="mb-2 shrink-0 rounded-xl border border-red-400/25 bg-red-400/10 p-2.5 text-xs text-red-200 sm:mb-4 sm:p-3 sm:text-sm">{error}</div>}
        {disconnected && <div className="mb-2 flex shrink-0 items-center gap-2 rounded-xl border border-red-400/25 bg-red-400/10 p-2.5 text-xs text-red-200 sm:mb-4 sm:p-3 sm:text-sm"><Wifi size={16}/> {phaseStatus || "প্রতিপক্ষের সংযোগ বিচ্ছিন্ন হয়েছে।"}</div>}

        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col py-1 sm:py-4">
            <main className="flex w-full flex-1 flex-col gap-2 sm:gap-4">
                <div className="order-2 hidden w-full items-stretch gap-3 pb-2 md:flex">
                    <div className="grid flex-1 grid-cols-2 gap-3.5">
                        <div className={`flex min-w-0 items-center gap-3 rounded-2xl border px-5 py-4 transition-colors duration-200 ${ownAnswerTone}`}>
                            <UserAvatar 
                                user={normalizedOwnPlayer} 
                                size="md" 
                                variant="figure" 
                                containerClassName="h-14 w-14 shrink-0" 
                            />
                            <div className="min-w-0">
                                <span className="inline-flex max-w-[180px] items-center gap-1 truncate text-base font-semibold text-zinc-100 sm:text-lg"><AcademicLevelIcon user={ownPlayer} />{ownPlayer?.username || "আপনি"}</span>
                                <span className="bangla-digits block text-lg font-extrabold text-cyan-100 sm:text-xl">{formatBanglaNumber(ownScore)} <span className="text-xs font-semibold text-cyan-100/60">পয়েন্ট</span></span>
                            </div>
                            {ownAnswerLabel && <span className={`ml-auto text-xs font-bold ${ownAnswerLabel === "সঠিক" ? "text-emerald-200" : "text-rose-200"}`}>{ownAnswerLabel}</span>}
                        </div>
                        <div className={`flex min-w-0 items-center justify-end gap-3 rounded-2xl border px-5 py-4 transition-colors duration-200 ${opponentAnswerTone}`}>
                            {opponentAnswerLabel && <span className={`text-xs font-bold ${opponentAnswerLabel === "সঠিক" ? "text-emerald-200" : "text-rose-200"}`}>{opponentAnswerLabel}</span>}
                            <div className="min-w-0 text-right">
                                <span className="inline-flex max-w-[180px] items-center gap-1 truncate text-base font-semibold text-zinc-100 sm:text-lg"><AcademicLevelIcon user={opponent} />{opponent?.username || "প্রতিপক্ষ"}</span>
                                <span className="bangla-digits block text-lg font-extrabold text-cyan-100 sm:text-xl">{formatBanglaNumber(opponentScore)} <span className="text-xs font-semibold text-cyan-100/60">পয়েন্ট</span></span>
                            </div>
                            <UserAvatar 
                                user={normalizedOpponent} 
                                size="md" 
                                variant="figure" 
                                containerClassName="h-14 w-14 shrink-0" 
                            />
                        </div>
                    </div>
                    <button type="button" onClick={() => { setIsChatOpen((old) => !old); setUnreadMessages(0); }} className="relative shrink-0 rounded-xl border border-white/10 bg-[#111318] px-4 text-zinc-300 transition-colors hover:bg-[#161920]" aria-label="চ্যাট খুলুন">
                        <MessageCircle size={18}/>
                        {!isChatOpen && unreadMessages > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.6)]"/>}
                    </button>
                </div>

                <div className="order-1 flex w-full flex-1 flex-col rounded-2xl border border-white/10 bg-[#111318] p-3 shadow-xl sm:p-6 md:p-8">
                    {question ? <>
                        <div className="mb-1.5 shrink-0 text-[10px] text-zinc-500 sm:mb-2 sm:text-xs">প্রশ্ন {formatBanglaNumber(questionIndex + 1)} · বোর্ড প্রশ্ন</div>
                        <div className="shrink-0 pr-0.5">
                            <McqPrompt question={question} large/>
                        </div>
                        <div className="mt-2.5 grid shrink-0 grid-cols-1 gap-2 sm:mt-4 sm:gap-3 md:grid-cols-2">
                            {(question.options || []).map((option, index) => {
                                const key = ANSWERS[index];
                                const chosen = selected === key;
                                const correct = answerState?.resolved && (answerState.correctAnswer === key || (chosen && answerState.correctAnswer == null && answerState.correct === true));
                                const wrong = answerState?.resolved && chosen && answerState.correct === false;
                                return <button key={key} disabled={Boolean(selected) || isTimeUp} onClick={() => submitAnswer(key)} className={`flex min-h-[44px] items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-[15px] font-medium transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-90 sm:min-h-[48px] sm:gap-4 sm:px-4 sm:py-3 sm:text-base md:text-lg ${correct ? "border-emerald-500/50 bg-emerald-950/35 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.12)]" : wrong ? "border-rose-500/50 bg-rose-950/35 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.12)]" : chosen ? "border-sky-500/50 bg-sky-950/25 text-sky-200" : "border-white/10 bg-[#111318] text-zinc-200 hover:border-white/25 hover:bg-[#161920]"}`}>
                                    <McqOptionBody value={option} label={key} selected={chosen} large status={correct ? "correct" : wrong ? "incorrect" : "selected"}/>
                                </button>;
                            })}
                        </div>
                    </> : <LoadingState compact title="পরের রাউন্ড আসছে" detail="নতুন প্রশ্ন প্রস্তুত হচ্ছে…" className="grid min-h-[280px] content-center sm:min-h-[380px]"/>}
                </div>
            </main>

            {isChatOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-xs sm:items-center sm:p-4">
                <aside className="flex h-[56dvh] max-h-[80vh] min-h-0 w-full flex-col overflow-hidden rounded-t-3xl border-t border-white/15 bg-[#1e2026]/98 shadow-2xl backdrop-blur-2xl sm:h-[420px] sm:max-w-md sm:rounded-2xl sm:border sm:border-white/15 sm:bg-[#111318] sm:backdrop-blur-none">
                    <div className="mx-auto mb-1 mt-2.5 h-1 w-10 rounded-full bg-white/20 sm:hidden"/>
                    <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-2.5 sm:py-3">
                        <div>
                            <div className="flex items-center gap-2 text-sm font-bold sm:font-semibold"><MessageCircle size={16} className="text-sky-300"/>ব্যাটল চ্যাট</div>
                            <div className="mt-0.5 text-[11px] text-paper/45 sm:mt-1 sm:text-xs sm:text-paper/35">সৌহার্দ্যপূর্ণ থাকুন</div>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="bangla-digits rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-paper/60 sm:px-2.5 sm:py-1 sm:text-xs sm:text-paper/45">{formatBanglaNumber(messages.length)}</span>
                            <button type="button" onClick={() => setIsChatOpen(false)} className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.06] text-zinc-400 transition hover:bg-white/10 hover:text-white sm:bg-transparent" aria-label="চ্যাট বন্ধ করুন"><X size={16}/></button>
                        </div>
                    </div>
                    <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-white/[0.05] px-3.5 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:hidden">
                        {QUICK_PHRASES.map((phrase) => <button key={phrase} type="button" onClick={() => sendChat(phrase)} disabled={chatSending} className="shrink-0 rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-paper/85 transition active:scale-95 hover:bg-white/10 disabled:opacity-50">{phrase}</button>)}
                    </div>
                    <div ref={chatMessageRef} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3.5 sm:p-4">
                        {messages.length === 0 && <div className="grid h-full place-items-center px-5 text-center"><div><MessageCircle className="mx-auto mb-3 text-paper/20" size={30}/><p className="text-xs font-semibold text-paper/60 sm:text-sm">এখনো কোনো বার্তা নেই</p><p className="mt-1 text-[11px] text-paper/40 sm:text-xs">খেলার ফাঁকে শুভেচ্ছা জানান।</p></div></div>}
                        {messages.map((message) => {
                            const messageUser = String(message.userId) === String(me) ? ownPlayer : opponent;
                            return <div key={chatMessageKey(message)} className={`flex ${message.userId === me ? "justify-end" : "justify-start"}`}><div className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs leading-5 shadow-sm sm:max-w-[88%] sm:px-4 sm:py-3 sm:text-sm sm:leading-6 ${message.userId === me ? "rounded-br-sm bg-[#3b82f6] text-white sm:rounded-br-md sm:bg-brass-400/20 sm:text-paper" : "rounded-bl-sm bg-[#2a2d36] text-paper/95 sm:rounded-bl-md sm:bg-white/[.06] sm:text-paper/80"}`}><div className="mb-0.5 inline-flex items-center gap-1 text-[10px] font-medium tracking-wider text-white/70 sm:mb-1 sm:text-paper/35"><AcademicLevelIcon user={messageUser} />{message.username || (message.userId === me ? "আপনি" : "প্রতিপক্ষ")}</div>{message.text || message.message}</div></div>;
                        })}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 border-t border-white/[0.08] bg-[#18191e] px-3.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] pt-2.5 sm:border-white/10 sm:bg-transparent sm:p-3">
                        <textarea className="min-h-10 max-h-24 flex-1 resize-none rounded-xl border border-white/10 bg-[#252730] px-3.5 text-base text-white outline-none placeholder:text-paper/40 focus:border-sky-400/60 sm:rounded-2xl sm:bg-white/[.04] sm:px-3 sm:text-sm sm:text-paper sm:placeholder:text-paper/30 sm:focus:border-brass-400/50" maxLength={config.maxMessageLength} value={chatText} onChange={(event) => setChatText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendChat(); } }} placeholder="বার্তা লিখুন…"/>
                        <button className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#3b82f6] text-white transition active:scale-95 hover:bg-blue-500 disabled:opacity-40 sm:h-9 sm:w-9 sm:bg-brass-400 sm:text-ink-950 sm:hover:bg-brass-300" disabled={chatSending || !chatText.trim()} onClick={sendChat} aria-label="চ্যাট বার্তা পাঠান"><Send size={16}/></button>
                    </div>
                </aside>
            </div>}

            {isQuitConfirmOpen && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsQuitConfirmOpen(false); }}>
                <div role="dialog" aria-modal="true" aria-labelledby="quit-battle-title" className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#14161b] p-5 shadow-2xl">
                    <h2 id="quit-battle-title" className="text-base font-semibold text-zinc-100">ব্যাটল ছেড়ে যাবেন?</h2>
                    <p className="mt-2 text-sm leading-6 text-zinc-400">আপনি চলে গেলে এই ম্যাচটি শেষ হয়ে যাবে।</p>
                    <div className="mt-5 flex justify-end gap-2">
                        <button type="button" onClick={() => setIsQuitConfirmOpen(false)} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-zinc-300 hover:bg-white/10">বাতিল</button>
                        <button type="button" onClick={quit} className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/25">ছেড়ে দিন</button>
                    </div>
                </div>
            </div>}
        </div>
    </div>;
}