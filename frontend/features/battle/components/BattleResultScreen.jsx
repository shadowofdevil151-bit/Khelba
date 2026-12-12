import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check, Coins, Crown, Flag, Minus, Star, Swords, X } from "lucide-react";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { getBadgePortraitUrl } from "@/features/badges/aura/auraTypes";

function useAnimatedCounter(target, duration = 1200) {
    const [value, setValue] = useState(0);
    useEffect(() => {
        if (!target) {
            setValue(0);
            return;
        }
        const start = performance.now();
        let raf;
        const tick = (now) => {
            const progress = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(Math.round(target * eased));
            if (progress < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, duration]);
    return value;
}

const HEX = "polygon(50% 0, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)";

const getAvatar = (player) =>
    getBadgePortraitUrl(player) || player?.avatar_url || player?.avatar?.url || player?.avatar || "/avatar-placeholder.png";

// Full-screen MVP moment: blade slashes, impact flash, emblem slam, embers.
function MvpOverlay({ player, total, onClose }) {
    const embers = useMemo(() => Array.from({ length: 28 }, () => ({
        left: `${Math.random() * 100}%`,
        width: `${2 + Math.random() * 3}px`,
        height: `${4 + Math.random() * 10}px`,
        animation: `mvp-ember ${2.5 + Math.random() * 3}s linear ${Math.random() * 2}s infinite`,
    })), []);
    useEffect(() => {
        const onKey = (event) => { if (event.key === "Escape") onClose(); };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <div role="dialog" aria-modal="true" aria-label="MVP" className="mvp fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#07080b] bg-[radial-gradient(ellipse_at_50%_62%,rgba(234,88,12,.55),rgba(127,29,29,.25)_38%,transparent_72%)]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                {embers.map((style, i) => <span key={i} className="mvp-ember absolute bottom-0 rounded-full bg-amber-300 opacity-0 shadow-[0_0_8px_#f97316]" style={style} />)}
                <span className="mvp-slash absolute left-[-30%] top-[36%] h-1 w-[160%] bg-gradient-to-r from-transparent via-white to-transparent opacity-0 shadow-[0_0_30px_8px_#f97316]" style={{ "--r": "-24deg" }} />
                <span className="mvp-slash absolute left-[-30%] top-[36%] h-1 w-[160%] bg-gradient-to-r from-transparent via-white to-transparent opacity-0 shadow-[0_0_30px_8px_#ef4444]" style={{ "--r": "24deg", animationDelay: ".22s" }} />
                <span className="mvp-bar absolute inset-x-0 top-0 h-[8vh] bg-black" />
                <span className="mvp-bar absolute inset-x-0 bottom-0 h-[8vh] bg-black" />
                <span className="mvp-flash absolute inset-0 bg-amber-100 opacity-0" />
            </div>

            <div className="mvp-shake relative flex w-full max-w-sm flex-col items-center px-6 text-center">
                <div className="mvp-slam relative h-40 w-40 bg-gradient-to-b from-yellow-200 via-amber-500 to-red-700 p-1.5" style={{ clipPath: HEX }}>
                    <img src={getAvatar(player)} alt="" className="h-full w-full bg-[#14161b] object-cover" style={{ clipPath: HEX }} />
                </div>
                <div className="mvp-slam -mt-5 grid h-11 w-11 rotate-45 place-items-center border-2 border-amber-200 bg-red-700 shadow-[0_0_24px_#f97316]">
                    <Swords size={22} className="-rotate-45 text-amber-100" />
                </div>
                <h2 className="mvp-title mt-3 bg-gradient-to-b from-white via-amber-300 to-orange-700 bg-clip-text px-4 text-8xl font-black italic leading-none tracking-tight text-transparent drop-shadow-[0_6px_0_rgba(69,10,10,.9)]">MVP</h2>
                <div className="mvp-ribbon mt-4 w-full bg-gradient-to-r from-transparent via-red-700 to-transparent py-2 text-lg font-extrabold text-amber-100">
                    {formatBanglaNumber(total)}টির {formatBanglaNumber(total)}টিই সঠিক
                </div>
                <div className="mvp-ribbon mt-2 max-w-full truncate text-base font-bold text-white">{player?.username || "আপনি"}</div>
                <button type="button" autoFocus onClick={onClose} className="mvp-ribbon mt-8 min-h-12 w-full border border-amber-300/60 bg-amber-500/15 text-base font-extrabold text-amber-100 active:scale-95" style={{ clipPath: "polygon(6% 0,100% 0,94% 100%,0 100%)" }}>
                    ফলাফল দেখুন
                </button>
            </div>
            <style>{`
.mvp-bar { animation: mvp-fade .3s both; }
.mvp-slash { transform: rotate(var(--r)); animation: mvp-slash .5s ease-in both; }
.mvp-flash { animation: mvp-flash .55s ease-out .55s both; }
.mvp-shake { animation: mvp-shake .45s linear .75s; }
.mvp-slam { animation: mvp-slam .45s cubic-bezier(.2,1.4,.4,1) .5s both; }
.mvp-title { animation: mvp-slam .4s cubic-bezier(.2,1.4,.4,1) .85s both; }
.mvp-ribbon { animation: mvp-fade .4s ease-out 1.2s both; }
@keyframes mvp-fade { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes mvp-slash { 0% { opacity: 0; transform: translateX(-100%) rotate(var(--r)); } 50% { opacity: 1; } 100% { opacity: .25; transform: translateX(0) rotate(var(--r)); } }
@keyframes mvp-flash { 0% { opacity: 0; } 20% { opacity: .85; } 100% { opacity: 0; } }
@keyframes mvp-slam { from { opacity: 0; scale: 3; } to { opacity: 1; scale: 1; } }
@keyframes mvp-shake { 20% { transform: translate(-9px,6px); } 40% { transform: translate(8px,-5px); } 60% { transform: translate(-5px,-3px); } 80% { transform: translate(3px,2px); } }
@keyframes mvp-ember { 0% { opacity: 0; transform: translateY(0); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(30px,-90vh); } }
@media (prefers-reduced-motion: reduce) { .mvp * { animation: none !important; } }
`}</style>
        </div>
    );
}

export default function BattleResultScreen({
    error, final, me, onBackToChapters, onNewOpponent, chapter, opponent, ownPlayer, quitByMe = false,
}) {
    const result = final.playerResults?.[me] || {};
    const rivalResult = final.playerResults?.[opponent?.userId] || {};
    const hasStats = Boolean(final.playerResults?.[me]);
    const myScore = Number(final.scores?.[me] || 0);
    const rivalScore = Number(final.scores?.[opponent?.userId] || 0);
    const penalty = Number(result.forfeitPenalty) || 0;
    const net = (Number(result.matchPoints) || 0) - penalty;
    // Whoever quits loses, whatever the score was at that moment.
    const forfeited = quitByMe || penalty > 0;
    const rivalForfeited = Number(rivalResult.forfeitPenalty) > 0;
    const won = !forfeited && (rivalForfeited || myScore > rivalScore);
    const draw = !forfeited && !rivalForfeited && myScore === rivalScore;
    const lost = !won && !draw;

    // All-time battle score. Returns null when the server did not send it.
    const totalFor = (id, player) => {
        const all = final.totalBattlePoints;
        const value = [
            final.playerResults?.[id]?.totalBattlePoints,
            all && typeof all === "object" ? all[id] : id === me ? all : null,
            player?.totalBattlePoints,
        ].find((item) => item != null && Number.isFinite(Number(item)));
        return value == null ? null : Number(value);
    };

    const total = Number(final.totalQuestions) || 15;
    const correct = Number(result.correctAnswers) || 0;
    const wrong = Number(result.wrongAnswers) || 0;
    // MVP depends only on 15 correct answers, not on accuracy or winning.
    const isMvp = !forfeited && correct === 15;

    const [showMvp, setShowMvp] = useState(false);
    useEffect(() => {
        if (!isMvp) return undefined;
        const timer = setTimeout(() => setShowMvp(true), 300);
        return () => clearTimeout(timer);
    }, [isMvp]);
    const closeMvp = useCallback(() => setShowMvp(false), []);

    // One full screen, so the page behind must not scroll.
    useEffect(() => {
        const root = document.documentElement;
        const previous = root.style.overflow;
        root.style.overflow = "hidden";
        return () => { root.style.overflow = previous; };
    }, []);

    const myShown = useAnimatedCounter(myScore, 900);
    const rivalShown = useAnimatedCounter(rivalScore, 900);

    const headline = forfeited ? "রণে ভঙ্গ" : won ? "বিজয়!" : draw ? "সমানে সমান" : "পরাজয়";
    const subline = forfeited ? "আপনি ম্যাচ ছেড়ে দিয়েছেন। প্রতিপক্ষ জয়ী।"
        : rivalForfeited ? "প্রতিপক্ষ ময়দান ছেড়ে দিয়েছে।"
            : won ? "ময়দান আজ আপনার।"
                : draw ? "কেউ কাউকে ছাড় দেয়নি।" : "ঘুরে দাঁড়ান, বদলা নিন।";
    const signed = `${net > 0 ? "+" : net < 0 ? "−" : ""}${formatBanglaNumber(Math.abs(net))}`;
    const accuracy = Math.max(0, Math.min(100, Math.round(Number(result.accuracy || 0))));
    const skipped = Math.max(0, total - correct - wrong);
    const myTotal = totalFor(me, ownPlayer);
    const rivalTotal = totalFor(opponent?.userId, opponent);
    const myPart = myTotal == null || rivalTotal == null || myTotal + rivalTotal <= 0 ? 50 : Math.max(0, Math.min(100, (myTotal / (myTotal + rivalTotal)) * 100));
    const show = (value) => (value == null ? "—" : formatBanglaNumber(value));

    if (typeof document === "undefined") return null;

    return createPortal(
        <>
            {showMvp && <MvpOverlay player={ownPlayer} total={correct} onClose={closeMvp} />}
            <div className="rs fixed inset-0 z-[90] overflow-hidden bg-[#0e0f13] text-white">
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[65%]" style={{ background: `radial-gradient(ellipse at 50% 45%, ${draw ? "rgba(148,163,184,.16)" : "rgba(234,88,12,.24)"}, transparent 68%)` }} />
                <main className="relative mx-auto flex h-full max-w-md flex-col overflow-y-auto px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <header className="shrink-0 text-center">
                        <h1 className={`text-[clamp(1.9rem,6dvh,2.75rem)] font-black leading-snug ${won ? "text-amber-300" : draw ? "text-slate-100" : "text-red-400"}`}>{headline}</h1>
                        <p className="text-sm text-white/60 [@media(max-height:660px)]:hidden">{subline}</p>
                        {error && <p role="alert" className="truncate text-xs text-rose-300">{error}</p>}
                    </header>

                    <section className="mt-[3.5dvh] shrink-0 rounded-3xl border border-white/10 bg-[#171a21]/80 px-3 pb-3 pt-4 [@media(max-height:660px)]:pb-2 [@media(max-height:660px)]:pt-3">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                            <Side player={ownPlayer} name="আপনি" winner={won} quit={forfeited} />
                            <div className="relative flex items-center gap-2 text-5xl font-black tabular-nums">
                                <span className={won ? "text-amber-300" : "text-white/80"}>{formatBanglaNumber(myShown)}</span>
                                <span className="text-2xl text-white/25">:</span>
                                <span className={lost ? "text-amber-300" : "text-white/80"}>{formatBanglaNumber(rivalShown)}</span>
                            </div>
                            <Side player={opponent} name={opponent?.username || "প্রতিপক্ষ"} winner={lost} quit={rivalForfeited} />
                        </div>
                        <div className="relative mt-3 border-t border-white/10 pt-2">
                            <div className="flex items-baseline justify-between">
                                <span className="text-lg font-black tabular-nums text-sky-300">{show(myTotal)}</span>
                                <span className="text-[11px] text-white/50">মোট ব্যাটল স্কোর</span>
                                <span className="text-lg font-black tabular-nums text-rose-300">{show(rivalTotal)}</span>
                            </div>
                            {myTotal != null && rivalTotal != null && (
                                <div aria-hidden="true" className="mt-1 flex h-2 gap-0.5 overflow-hidden rounded-full">
                                    <span className="bg-sky-400" style={{ width: `${myPart}%` }} />
                                    <span className="flex-1 bg-rose-400" />
                                </div>
                            )}
                        </div>
                    </section>

                    <div className="flex flex-1 flex-col justify-center gap-2 py-2 [@media(max-height:660px)]:gap-1.5 [@media(max-height:660px)]:py-1.5">
                        {forfeited ? (
                            <section className="rounded-3xl border border-red-500/30 bg-red-500/10 p-5 text-center">
                                <Flag size={34} className="mx-auto text-red-400" />
                                <div className="mt-2 text-5xl font-black tabular-nums text-red-300">{penalty > 0 ? `−${formatBanglaNumber(penalty)}` : "—"}</div>
                                <div className="mt-1 text-sm text-red-100/70">ম্যাচ ছাড়ার জরিমানা</div>
                            </section>
                        ) : hasStats && (
                            <>
                                <section className="rounded-3xl border border-white/10 bg-[#171a21] p-3">
                                    <div className="flex items-center gap-4">
                                        <div className="relative h-[clamp(5.5rem,15dvh,8rem)] w-[clamp(5.5rem,15dvh,8rem)] shrink-0">
                                            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                                                <circle cx="50" cy="50" r="42" fill="none" strokeWidth="11" stroke="rgba(255,255,255,.08)" />
                                                <circle cx="50" cy="50" r="42" fill="none" strokeWidth="11" stroke="#34d399" strokeLinecap="round" pathLength="100" strokeDasharray={`${accuracy} 100`} opacity={accuracy ? 1 : 0} style={{ filter: "drop-shadow(0 0 5px #34d399)" }} />
                                            </svg>
                                            <div className="absolute inset-0 grid place-content-center text-center">
                                                <span className="text-2xl font-black">{formatBanglaNumber(accuracy)}%</span>
                                                <span className="text-[10px] text-white/50">নির্ভুলতা</span>
                                            </div>
                                        </div>
                                        <dl className="min-w-0 flex-1 space-y-1.5">
                                            <Stat icon={Check} label="সঠিক" value={correct} tone="bg-emerald-400/10 text-emerald-300" />
                                            <Stat icon={X} label="ভুল" value={wrong} tone="bg-red-400/10 text-red-300" />
                                            <Stat icon={Minus} label="বাকি" value={skipped} tone="bg-white/5 text-white/60" />
                                        </dl>
                                    </div>
                                    <div aria-hidden="true" className="mt-3 flex gap-1 [@media(max-height:660px)]:hidden">
                                        {Array.from({ length: total }, (_, i) => (
                                            <span key={i} className={`h-2 flex-1 rounded-full ${i < correct ? "bg-emerald-400" : i < correct + wrong ? "bg-red-500" : "bg-white/10"}`} />
                                        ))}
                                    </div>
                                </section>
                                <section className="flex items-center justify-between rounded-2xl border border-amber-400/30 bg-gradient-to-r from-amber-500/20 to-orange-500/5 px-4 py-2.5 [@media(max-height:660px)]:py-1">
                                    <span className="flex items-center gap-2 text-sm font-semibold text-amber-100"><Coins size={22} className="text-amber-300" /> এই ম্যাচের পয়েন্ট</span>
                                    <span className={`text-3xl font-black tabular-nums ${net < 0 ? "text-red-300" : "text-amber-300"}`}>{signed}</span>
                                </section>
                            </>
                        )}
                    </div>

                    <div className="flex shrink-0 flex-col gap-1.5">
                        {isMvp && (
                            <button type="button" onClick={() => setShowMvp(true)} className="flex min-h-9 items-center justify-center gap-2 text-sm font-bold text-amber-300">
                                <Star size={15} fill="currentColor" /> MVP আবার দেখুন
                            </button>
                        )}
                        {onNewOpponent && (
                            <button type="button" onClick={onNewOpponent} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-red-600 text-base font-extrabold shadow-[0_8px_24px_rgba(234,88,12,.35)] active:scale-[.98]">
                                <Swords size={19} /> নতুন প্রতিপক্ষ · অধ্যায় {formatBanglaNumber(Number(chapter))}
                            </button>
                        )}
                        <button type="button" onClick={onBackToChapters} className="flex min-h-11 items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-white/70 active:bg-white/10">
                            <ArrowLeft size={16} /> অধ্যায় নির্বাচনে ফিরুন
                        </button>
                    </div>
                </main>
                <style>{`@media (prefers-reduced-motion: reduce) { .rs * { animation: none !important; } }`}</style>
            </div>
        </>,
        document.body
    );
}

// Real particle fire rising from a ring around the winner's avatar.
function FireAura() {
    const ref = useRef(null);
    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        if (!ctx) return undefined;
        const S = 320, R = 74;
        canvas.width = S;
        canvas.height = S;
        const sprite = (rgb) => {
            const c = document.createElement("canvas");
            c.width = c.height = 64;
            const g = c.getContext("2d");
            const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
            fill.addColorStop(0, `rgba(${rgb},1)`);
            fill.addColorStop(1, `rgba(${rgb},0)`);
            g.fillStyle = fill;
            g.fillRect(0, 0, 64, 64);
            return c;
        };
        const colors = [sprite("255,220,110"), sprite("255,125,20"), sprite("200,30,10")];
        const spawn = (p = {}) => {
            const a = Math.random() * Math.PI * 2;
            p.x = S / 2 + Math.cos(a) * R;
            p.y = S / 2 + 12 + Math.sin(a) * R;
            p.vx = Math.cos(a) * 0.25;
            p.vy = -1 - Math.random() * 1.8;
            p.age = 0;
            p.life = 24 + Math.random() * 30;
            p.size = Math.random() < 0.06 ? 4 : 14 + Math.random() * 14;
            return p;
        };
        const parts = Array.from({ length: 340 }, () => spawn());
        const step = () => {
            ctx.clearRect(0, 0, S, S);
            ctx.globalCompositeOperation = "lighter";
            parts.forEach((p) => {
                p.age += 1;
                if (p.age > p.life) spawn(p);
                const t = p.age / p.life;
                p.x += p.vx + Math.sin((p.age + p.life) / 6) * 0.4 - (p.x - S / 2) * t * 0.025;
                p.y += p.vy;
                const size = p.size * (1 - t * 0.7);
                ctx.globalAlpha = Math.min(1, t * 6) * (1 - t) * 0.5;
                ctx.drawImage(colors[t < 0.25 ? 0 : t < 0.6 ? 1 : 2], p.x - size / 2, p.y - size * 1.2, size, size * 2.4);
            });
        };
        for (let i = 0; i < 80; i += 1) step();
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
        let raf;
        const loop = () => { step(); raf = requestAnimationFrame(loop); };
        loop();
        return () => cancelAnimationFrame(raf);
    }, []);
    // The canvas is 320 units for a 136-unit avatar, so it scales with it.
    return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[235%] w-[235%] max-w-none -translate-x-1/2 -translate-y-1/2" />;
}

function Side({ player, name, winner, quit }) {
    return (
        <div className="flex min-w-0 flex-col items-center gap-2">
            <div className="relative h-[clamp(3.75rem,10dvh,5rem)] w-[clamp(3.75rem,10dvh,5rem)]">
                {winner && <FireAura />}
                <img src={getAvatar(player)} alt="" className={`relative h-full w-full rounded-full border-2 bg-[#171a21] object-cover ${winner ? "border-amber-300 shadow-[0_0_20px_rgba(251,146,60,.9)]" : "border-white/20"} ${quit ? "grayscale" : ""}`} />
                {winner && <Crown size={22} fill="currentColor" aria-label="বিজয়ী" className="absolute -top-5 left-1/2 -translate-x-1/2 text-amber-300" />}
            </div>
            <span className="relative max-w-full truncate text-xs font-bold">{name}</span>
        </div>
    );
}

function Stat({ icon: Icon, label, value, tone }) {
    return (
        <div className={`flex items-center gap-2 rounded-xl px-3 py-1 ${tone}`}>
            <Icon size={16} strokeWidth={3} />
            <dt className="text-sm font-semibold">{label}</dt>
            <dd className="ml-auto text-xl font-black tabular-nums">{formatBanglaNumber(value)}</dd>
        </div>
    );
}