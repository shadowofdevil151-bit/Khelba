"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, Layers3, LoaderCircle, LockKeyhole, RotateCcw, X } from "lucide-react";
import LoadingState from "@/components/LoadingState";
import RequestErrorState from "@/components/RequestErrorState";
import CqChapterAchievement from "@/features/academy/components/CqChapterAchievement";
import { useAuth } from "@/hooks/useAuth";
import { useAnalytics } from "@/contexts/AnalyticsProvider";
import { api } from "@/lib/api";
import { cache, cacheKeys } from "@/lib/cache";
import { academyChapterTitle, academySubjectCodeForPaper } from "@/lib/cqData";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { syncAcademicProgress } from "@/features/academic/lib/academicLevel";

export default function CqChapterPage() {
    const { subject, chapter } = useParams();
    const { user, setUser } = useAuth();
    const isGuest = !user;
    const { getCqChapterSummary, getCatalogStats, invalidateAcademic, resumeVersion, cache } = useAnalytics();
    const level = user?.profile?.education_level || "HSC";
    const profileStream = user?.profile?.education_stream || "SCIENCE";
    const [subjectCode, setSubjectCode] = useState(subject);
    const [summary, setSummary] = useState(null);
    const [loadingSummary, setLoadingSummary] = useState(true);
    const [error, setError] = useState(false);
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [resetError, setResetError] = useState(false);
    // ✅ GUEST: real totals + real topics from catalog-stats
    const [guestTotals, setGuestTotals] = useState({ total_cqs: 0, total_unique_cqs: 0, topics: [] });
    const [guestLoading, setGuestLoading] = useState(false);
    const chapterTitle = academyChapterTitle(subjectCode, chapter, level);

    useEffect(() => {
        const query = new URLSearchParams(window.location.search);
        setSubjectCode(academySubjectCodeForPaper(subject, query.get("paper"), level, profileStream));
    }, [subject, level, profileStream]);

    useEffect(() => {
        if (!isGuest || !subjectCode) return undefined;
        let active = true;
        const controller = new AbortController();
        setGuestLoading(true);
        setError(false);
        (async () => {
            try {
                const stats = await getCatalogStats(subjectCode);
                if (!active) return;
                const chapters = stats?.cq?.[subjectCode]?.chapters || [];
                const found = chapters.find((ch) => Number(ch.chapter) === Number(chapter));
                setGuestTotals({
                    total_cqs: Number(found?.total_cqs) || 0,
                    total_unique_cqs: Number(found?.total_unique_cqs) || 0,
                    topics: Array.isArray(found?.topics)
                        ? found.topics.map((t) => ({
                            topic_id: t.topic_id,
                            topic_name: t.topic_name || "টপিক",
                            total_questions: Number(t.total_questions) || 0,
                            completed_questions_count: 0
                        }))
                        : []
                });
            } catch (requestError) {
                if (requestError.name !== "AbortError" && active) setError(true);
            } finally {
                if (active) setGuestLoading(false);
            }
        })();
        return () => { active = false; controller.abort(); };
    }, [isGuest, subjectCode, chapter, getCatalogStats]);

    useEffect(() => {
        if (isGuest || !subjectCode) return undefined;
        let active = true;
        const cacheKey = cacheKeys.cqChapterSummary(subjectCode, chapter);
        const cachedMeta = cache.getWithMeta(cacheKey);
        if (cachedMeta && cachedMeta.data) {
            setSummary(cachedMeta.data);
            setError(false);
            if (cachedMeta.isStale) {
                getCqChapterSummary(subjectCode, chapter, {
                    staleWhileRevalidate: true,
                    onRevalidate: (freshData) => { if (active) setSummary(freshData); }
                }).catch(() => { });
            }
            setLoadingSummary(false);
            return () => { active = false; };
        }
        setLoadingSummary(true);
        setError(false);
        setSummary(null);
        getCqChapterSummary(subjectCode, chapter)
            .then((data) => { if (active) setSummary(data); })
            .catch(() => { if (active) setError(true); })
            .finally(() => { if (active) setLoadingSummary(false); });
        return () => { active = false; };
    }, [isGuest, subjectCode, chapter, getCqChapterSummary, resumeVersion, cache]);

    const totalUniqueQuestions = isGuest
        ? guestTotals.total_unique_cqs
        : Math.max(0, Number(summary?.total_unique_cqs) || 0);
    const totalCqs = isGuest
        ? guestTotals.total_cqs
        : Math.max(0, Number(summary?.total_cqs) || 0);
    const completedUniqueQuestions = isGuest
        ? 0
        : Math.min(totalUniqueQuestions, Math.max(0, Number(summary?.completed_unique_cqs_count) || 0));
    const uniqueProgress = totalUniqueQuestions > 0
        ? Math.round((completedUniqueQuestions / totalUniqueQuestions) * 100)
        : 0;
    const hasCqProgress = Boolean(
        summary?.completed_cqs_count ||
        summary?.completed_unique_cqs_count ||
        summary?.topics?.some((topic) => topic.completed_questions_count > 0)
    );
    // ✅ UNIFIED: guests get real topics from catalog stats now
    const topics = isGuest ? (guestTotals.topics || []) : (summary?.topics || []);

    const resetProgress = async () => {
        if (resetting) return;
        setResetting(true);
        setResetError(false);
        try {
            const body = await api("/academic/cq/reset-progress", {
                method: "POST",
                body: JSON.stringify({ subject_code: subjectCode, chapter: Number(chapter) })
            });
            syncAcademicProgress(setUser, body.data.academicProgress);
            invalidateAcademic(subjectCode);
            setSummary(body.data);
            setShowResetConfirm(false);
        } catch {
            setResetError(true);
        } finally {
            setResetting(false);
        }
    };

    const paper = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search).get("paper") || "1";
    const subjectHref = `/academy/${subject}?type=cq&paper=${paper}`;
    const UniqueCard = totalUniqueQuestions > 0 ? Link : "div";
    const uniqueCardProps = totalUniqueQuestions > 0
        ? { href: `/academy/${subject}/${chapter}/cq/unique?paper=${paper}` }
        : {};

    if (isGuest && guestLoading) return <LoadingState title="CQ অধ্যায় প্রস্তুত হচ্ছে" detail="বিষয়ভিত্তিক প্রশ্ন সাজানো হচ্ছে…" />;
    if (!isGuest && loadingSummary) return <LoadingState title="CQ অধ্যায় প্রস্তুত হচ্ছে" detail="বিষয়ভিত্তিক প্রশ্ন সাজানো হচ্ছে…" />;
    if (error) return <RequestErrorState title="CQ অধ্যায় লোড করা যায়নি" detail="সংযোগে সাময়িক সমস্যা হয়েছে। আবার চেষ্টা করুন." onRetry={() => window.location.reload()} />;

    return (
        <div className="mx-auto max-w-5xl">
            <header className="mb-6 flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <p className="text-xs font-medium text-zinc-500">{subjectCode} · CQ অনুশীলন</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                        <span className="bangla-digits rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-sm font-semibold text-sky-400">অধ্যায় {formatBanglaNumber(chapter)}</span>
                        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">{chapterTitle}</h1>
                    </div>
                </div>
                <Link href={subjectHref} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-zinc-300 transition-colors hover:bg-white/10">
                    <ArrowLeft size={14} /> ফিরে যান
                </Link>
            </header>
            <section className="mb-6 grid min-w-0 grid-cols-3 gap-2 sm:gap-3">
                <SummaryCard label="মোট CQ" value={totalCqs} tone="sky" />
                <SummaryCard label="ইউনিক CQ" value={totalUniqueQuestions} tone="violet" />
                <SummaryCard label="সম্পন্ন" value={completedUniqueQuestions} tone="emerald" />
            </section>
            {!isGuest && <CqChapterAchievement completed={completedUniqueQuestions} total={totalUniqueQuestions} />}
            {!isGuest && (
                <div className="mb-5 flex flex-wrap items-center justify-end gap-3">
                    <button type="button" onClick={() => { setResetError(false); setShowResetConfirm(true); }}
                        disabled={resetting || !hasCqProgress}
                        title={!hasCqProgress ? "এই অধ্যায়ে এখনো কোনো CQ সম্পন্ন হয়নি" : "এই অধ্যায়ের CQ অগ্রগতি রিসেট করুন"}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[.035] px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-rose-300/25 hover:bg-rose-300/[.06] hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-40">
                        <RotateCcw size={13} /> অগ্রগতি রিসেট
                    </button>
                </div>
            )}
            <UniqueCard {...uniqueCardProps} className={`group mb-7 block rounded-2xl border border-violet-300/25 bg-gradient-to-br from-violet-500/[.13] via-[#14161b] to-fuchsia-500/[.08] p-4 shadow-[0_12px_32px_rgba(76,29,149,.14)] sm:p-5 ${totalUniqueQuestions > 0 ? "transition hover:border-violet-300/45" : "opacity-70"}`}>
                <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-violet-300/20 bg-violet-300/10 text-violet-200"><Layers3 size={20} /></span>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="font-semibold text-white">ইউনিক CQ</h2>
                            {totalUniqueQuestions > 0 && <ArrowRight size={17} className="shrink-0 text-violet-200 transition-transform group-hover:translate-x-1" />}
                        </div>
                        <p className="mt-1 text-xs text-zinc-400">{totalUniqueQuestions > 0 ? "একবার করে আসা সব আলাদা CQ অনুশীলন করুন" : "এই অধ্যায়ে কোনো ইউনিক CQ নেই"}</p>
                    </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 text-xs">
                    <span className="text-zinc-400">সম্পন্ন {formatBanglaNumber(completedUniqueQuestions)} / {formatBanglaNumber(totalUniqueQuestions)}</span>
                    <span className="bangla-digits font-semibold tabular-nums text-violet-100">{formatBanglaNumber(uniqueProgress)}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-violet-950/80">
                    <div className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-pink-300 shadow-[0_0_12px_rgba(217,70,239,.35)] transition-[width] duration-700" style={{ width: `${uniqueProgress}%` }} />
                </div>
            </UniqueCard>
            <section aria-label="CQ টপিক বেছে নিন" className="mb-6">
                <div className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="font-semibold text-white">টপিক</h2>
                    <span className="text-xs text-zinc-500">{formatBanglaNumber(topics.length)}টি</span>
                </div>
                {topics.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-[#14161b] p-8 text-center text-zinc-400">
                        এই অধ্যায়ে কোনো টপিক পাওয়া যায়নি।
                    </div>
                ) : (
                    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                        {topics.map((topic) => {
                            const total = Math.max(0, Number(topic.total_questions) || 0);
                            const completed = isGuest
                                ? 0
                                : Math.min(total, Math.max(0, Number(topic.completed_questions_count) || 0));
                            const progress = total ? Math.round((completed / total) * 100) : 0;
                            if (isGuest) {
                                return (
                                    <div key={topic.topic_id} className="group relative block w-full min-w-0 rounded-xl border border-white/10 bg-[#14161b] p-4 opacity-70">
                                        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-black/25 backdrop-blur-[1px]">
                                            <div className="flex flex-col items-center gap-1.5">
                                                <LockKeyhole size={20} className="text-zinc-300" />
                                                <span className="text-[10px] font-semibold text-zinc-300">লগ ইন করুন</span>
                                            </div>
                                        </div>
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <h3 className="line-clamp-2 break-words font-semibold text-zinc-300">{topic.topic_name}</h3>
                                                <p className="mt-1 text-xs text-zinc-500">{formatBanglaNumber(total)}টি CQ</p>
                                            </div>
                                            <span className="shrink-0 text-xs font-semibold tabular-nums text-zinc-500">0%</span>
                                        </div>
                                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                                            <div className="h-full rounded-full bg-gradient-to-r from-zinc-500 to-zinc-600" style={{ width: `0%` }} />
                                        </div>
                                    </div>
                                );
                            }
                            return (
                                <Link
                                    key={topic.topic_id}
                                    href={`/academy/${subject}/${chapter}/cq/${encodeURIComponent(topic.topic_id)}?paper=${paper}`}
                                    className="group block w-full min-w-0 rounded-xl border border-white/10 bg-[#14161b] p-4 transition hover:border-sky-400/30 hover:bg-[#191c23]"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <h3 className="line-clamp-2 break-words font-semibold text-zinc-100">{topic.topic_name}</h3>
                                            <p className="mt-1 text-xs text-zinc-500">সম্পন্ন {formatBanglaNumber(completed)} / {formatBanglaNumber(total)}</p>
                                        </div>
                                        <span className="shrink-0 text-xs font-semibold tabular-nums text-sky-300">{formatBanglaNumber(progress)}%</span>
                                    </div>
                                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                                        <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-[width] duration-700" style={{ width: `${progress}%` }} />
                                    </div>
                                    <div className="mt-3 flex items-center justify-end gap-1 text-xs text-zinc-400 group-hover:text-sky-200">
                                        টপিক খুলুন <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </section>
            {isGuest && (
                <div className="relative mt-8 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1a1525] via-[#151720] to-[#1a1c24] p-6 text-center shadow-2xl sm:p-8">
                    <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-500/20 blur-3xl" />
                    <div className="relative">
                        <h3 className="text-xl font-bold text-white sm:text-2xl">সম্পূর্ণ CQ অনুশীলন করুন</h3>
                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-300">
                            লগ ইন করুন সব টপিক আনলক করতে এবং আপনার অগ্রগতি ট্র্যাক করতে।
                        </p>
                        <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
                            <Link href="/login" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4468c3] px-6 text-sm font-semibold text-white shadow-lg shadow-blue-900/30 transition hover:bg-[#5579d1]">
                                লগ ইন করুন
                            </Link>
                            <Link href="/register" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-6 text-sm font-semibold text-zinc-200 transition hover:bg-white/[.08]">
                                সাইন আপ করুন
                            </Link>
                        </div>
                    </div>
                </div>
            )}
            {!isGuest && showResetConfirm && (
                <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
                    <section role="alertdialog" aria-modal="true" aria-labelledby="cq-reset-title" aria-describedby="cq-reset-description"
                        className="w-full max-w-md rounded-2xl border border-rose-300/20 bg-[#191a20] p-5 shadow-[0_24px_80px_rgba(0,0,0,.6)] sm:p-6">
                        <div className="flex items-start gap-3">
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-rose-300/20 bg-rose-300/[.08] text-rose-200"><AlertTriangle size={19} /></span>
                            <div className="min-w-0 flex-1">
                                <h2 id="cq-reset-title" className="font-semibold text-white">এই অধ্যায়ের অগ্রগতি রিসেট করবেন?</h2>
                                <p id="cq-reset-description" className="mt-2 text-sm leading-6 text-zinc-400">এই অধ্যায়ের সম্পন্ন CQ-গুলো আবার বাকি হিসেবে দেখাবে। আপনার MCQ অগ্রগতিতে কোনো পরিবর্তন হবে না।</p>
                            </div>
                            <button type="button" onClick={() => setShowResetConfirm(false)} disabled={resetting} aria-label="বন্ধ করুন"
                                className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-white/[.06] hover:text-white disabled:opacity-50"><X size={17} /></button>
                        </div>
                        {resetError && <p role="alert" className="mt-3 text-sm text-rose-300">রিসেট করা যায়নি। আবার চেষ্টা করুন।</p>}
                        <div className="mt-5 flex justify-end gap-2">
                            <button type="button" onClick={() => setShowResetConfirm(false)} disabled={resetting}
                                className="min-h-10 rounded-xl border border-white/10 px-4 text-sm font-medium text-zinc-300 transition hover:bg-white/[.05] disabled:opacity-50">বাতিল</button>
                            <button type="button" onClick={resetProgress} disabled={resetting}
                                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-300/25 bg-rose-400/[.12] px-4 text-sm font-semibold text-rose-100 transition hover:bg-rose-400/[.2] disabled:opacity-60">
                                {resetting && <LoaderCircle size={15} className="animate-spin" />}হ্যাঁ, রিসেট করো
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}

function SummaryCard({ label, value, tone }) {
    const tones = {
        sky: { card: "border-sky-400/20 from-sky-500/[.16] via-[#14161b] to-cyan-500/[.08]", value: "text-sky-200" },
        violet: { card: "border-violet-400/20 from-violet-500/[.16] via-[#14161b] to-fuchsia-500/[.08]", value: "text-violet-200" },
        emerald: { card: "border-emerald-400/20 from-emerald-500/[.16] via-[#14161b] to-teal-500/[.08]", value: "text-emerald-200" }
    };
    const styles = tones[tone] || tones.sky;
    return <div className={`min-w-0 rounded-xl border bg-gradient-to-br p-3 shadow-sm ${styles.card}`}>
        <p className="truncate text-[10px] text-zinc-300 sm:text-xs">{label}</p>
        <p className={`bangla-digits mt-1 text-base font-bold tabular-nums sm:text-lg ${styles.value}`}>{formatBanglaNumber(value || 0)}</p>
    </div>;
}