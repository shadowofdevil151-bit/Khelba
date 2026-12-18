"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpenCheck, Check, CheckCircle2, ChevronDown, Clock3, ListFilter, LoaderCircle } from "lucide-react";
import LoadingState from "@/components/LoadingState";
import RequestErrorState from "@/components/RequestErrorState";
import CqChapterAchievement from "@/features/academy/components/CqChapterAchievement";
import ScrollToTopButton from "@/features/academy/components/ScrollToTopButton";
import { McqContent } from "@/features/academy/components/McqQuestionContent";
import { useAuth } from "@/hooks/useAuth";
import { useAnalytics } from "@/contexts/AnalyticsProvider";
import { api } from "@/lib/api";
import { cache, cacheKeys } from "@/lib/cache";
import { academyChapterTitle, academySubjectCodeForPaper } from "@/lib/cqData";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { syncAcademicProgress } from "@/features/academic/lib/academicLevel";

const questionLabels = ["ক", "খ", "গ", "ঘ"];

export default function CqTopicPage() {
    const { subject, chapter, topicId: routeTopicId } = useParams();
    const topicId = Array.isArray(routeTopicId) ? routeTopicId[0] : routeTopicId;
    const isUnique = topicId === "unique";
    const { user, setUser } = useAuth();
    const isGuest = !user;
    const { getCqChapterSummary, getCatalogStats, invalidateAcademic, resumeVersion, cache } = useAnalytics();
    const level = user?.profile?.education_level || "HSC";
    const profileStream = user?.profile?.education_stream || "SCIENCE";
    const [subjectCode, setSubjectCode] = useState(subject);
    const [summary, setSummary] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [loadingSummary, setLoadingSummary] = useState(true);
    const [loadingQuestions, setLoadingQuestions] = useState(false);
    const [error, setError] = useState(false);
    const [questionError, setQuestionError] = useState(false);
    const [completedIds, setCompletedIds] = useState(new Set());
    const [savingId, setSavingId] = useState(null);
    const [saveError, setSaveError] = useState(false);
    const [questionFilter, setQuestionFilter] = useState("remaining");
    const [teaserTotal, setTeaserTotal] = useState(0);
    // ✅ GUEST: real totals for the current chapter/topic
    const [guestTotals, setGuestTotals] = useState({ total: 0, name: null });
    const chapterTitle = academyChapterTitle(subjectCode, chapter, level);

    useEffect(() => {
        const query = new URLSearchParams(window.location.search);
        setSubjectCode(academySubjectCodeForPaper(subject, query.get("paper"), level, profileStream));
    }, [subject, level, profileStream]);

    useEffect(() => {
        if (!subjectCode) return;
        let active = true;
        const cacheKey = cacheKeys.cqChapterSummary(subjectCode, chapter);
        const cachedMeta = cache.getWithMeta(cacheKey);
        if (cachedMeta && cachedMeta.data) {
            setSummary(cachedMeta.data);
            setError(false);
            if (cachedMeta.isStale) {
                getCqChapterSummary(subjectCode, chapter, { staleWhileRevalidate: true, onRevalidate: (freshData) => { if (active) setSummary(freshData); } }).catch(() => { });
            }
            setLoadingSummary(false);
            return () => { active = false; };
        }
        setLoadingSummary(true);
        setError(false);
        setSummary(null);
        getCqChapterSummary(subjectCode, chapter).then((data) => { if (active) setSummary(data); }).catch(() => { if (active) setError(true); }).finally(() => { if (active) setLoadingSummary(false); });
        return () => { active = false; };
    }, [subjectCode, chapter, getCqChapterSummary, resumeVersion, cache]);

    // ✅ GUEST TEASER LOGIC — real totals + topic-scoped preview
    useEffect(() => {
        if (!isGuest || !subjectCode) return undefined;
        const controller = new AbortController();
        let active = true;
        const loadGuest = async () => {
            setLoadingQuestions(true);
            setQuestionError(false);
            // 1. Real totals from catalog stats (best-effort)
            try {
                const stats = await getCatalogStats(subjectCode);
                if (!active) return;
                const chapters = stats?.cq?.[subjectCode]?.chapters || [];
                const found = chapters.find((ch) => Number(ch.chapter) === Number(chapter));
                if (isUnique) {
                    setGuestTotals({ total: Number(found?.total_unique_cqs) || 0, name: null });
                } else {
                    const topic = (found?.topics || []).find((t) => String(t.topic_id) === String(topicId));
                    setGuestTotals({
                        total: Number(topic?.total_unique_questions) || Number(topic?.total_questions) || Number(found?.total_unique_cqs) || 0,
                        name: topic?.topic_name || null
                    });
                }
            } catch { /* totals are optional — teaser still works */ }
            if (!active) return;
            // 2. Teaser questions — topic-scoped so guests see the RIGHT questions
            try {
                const params = new URLSearchParams({
                    subject_code: subjectCode,
                    chapter: String(chapter),
                    type: "cq",
                    limit: "5"
                });
                if (isUnique) params.set("unique", "true");
                else params.set("topic_id", topicId);
                const body = await api(`/public/academic/teaser?${params}`, { signal: controller.signal });
                if (!active || controller.signal.aborted) return;
                const cqList = Array.isArray(body.data) ? body.data : [];
                setQuestions(cqList);
                setTeaserTotal(cqList.length);
            } catch (requestError) {
                if (requestError.name !== "AbortError" && active) setQuestionError(true);
            } finally {
                if (active) setLoadingQuestions(false);
            }
        };
        loadGuest();
        return () => { active = false; controller.abort(); };
    }, [isGuest, subjectCode, chapter, topicId, isUnique, getCatalogStats]);

    const loadQuestions = useCallback(async (signal) => {
        setLoadingQuestions(true);
        setQuestionError(false);
        try {
            const allQuestions = [];
            const seenCursors = new Set();
            let cursor = null;
            while (true) {
                const params = new URLSearchParams({ subject_code: subjectCode, chapter: String(chapter), limit: "50", unique: isUnique ? "true" : "false" });
                if (!isUnique) params.set("topic_id", topicId);
                if (cursor) params.set("cursor", cursor);
                const body = await api(`/academic/cq/questions?${params}`, { signal });
                if (signal?.aborted) return;
                const page = body.data?.questions;
                if (!Array.isArray(page) || typeof body.data.has_more !== "boolean") throw new Error("CQ প্রশ্নের তালিকা সঠিকভাবে পাওয়া যায়নি।");
                allQuestions.push(...page);
                if (!body.data.has_more) break;
                const nextCursor = body.data.next_cursor;
                if (!nextCursor || seenCursors.has(nextCursor) || page.length === 0) throw new Error("CQ প্রশ্নগুলো সম্পূর্ণভাবে লোড করা যায়নি।");
                seenCursors.add(nextCursor);
                cursor = nextCursor;
            }
            setQuestions(allQuestions);
        } catch (requestError) {
            if (requestError.name !== "AbortError") {
                console.error("Could not load all CQ topic questions. ", requestError);
                setQuestionError(true);
            }
        } finally {
            setLoadingQuestions(false);
        }
    }, [chapter, isUnique, subjectCode, topicId]);

    useEffect(() => {
        if (isGuest) return;
        const controller = new AbortController();
        setQuestions([]);
        setCompletedIds(new Set());
        loadQuestions(controller.signal);
        return () => controller.abort();
    }, [loadQuestions, isGuest]);

    const topicSummary = useMemo(() => summary?.topics?.find((topic) => topic.topic_id === topicId), [summary, topicId]);
    // ✅ Guests use real catalog totals for the progress bar
    const progressTotal = isGuest
        ? guestTotals.total
        : Math.max(0, Number(isUnique ? summary?.total_unique_cqs : topicSummary?.total_questions) || 0);
    const progressCompleted = isGuest
        ? 0
        : Math.min(progressTotal, Math.max(0, Number(isUnique ? summary?.completed_unique_cqs_count : topicSummary?.completed_questions_count) || 0));
    const progressPercentage = progressTotal > 0 ? Math.round((progressCompleted / progressTotal) * 100) : 0;
    const completedUniqueTotal = Math.max(0, Number(summary?.total_unique_cqs) || 0);
    const completedUniqueCount = Math.min(completedUniqueTotal, Math.max(0, Number(summary?.completed_unique_cqs_count) || 0));
    const questionIsDone = useCallback((question) => question.completed || completedIds.has(question._id), [completedIds]);
    const completedCount = useMemo(() => questions.reduce((count, question) => count + (questionIsDone(question) ? 1 : 0), 0), [questions, questionIsDone]);
    const questionFilters = [
        { id: "remaining", label: "Remaining", count: questions.length - completedCount, icon: Clock3 },
        { id: "completed", label: "Completed", count: completedCount, icon: CheckCircle2 },
        { id: "all", label: "All", count: questions.length, icon: ListFilter }
    ];
    const visibleQuestions = useMemo(() => questions.filter((question) => {
        const done = questionIsDone(question);
        return questionFilter === "all" || (questionFilter === "completed" ? done : !done);
    }), [questions, questionFilter, questionIsDone]);
    const paper = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search).get("paper") || "1";
    const chapterHref = `/academy/${subject}/${chapter}/cq?paper=${paper}`;
    const pageTitle = isUnique ? "ইউনিক CQ" : topicSummary?.topic_name || guestTotals.name || "CQ টপিক";

    const markDone = async (questionId) => {
        if (savingId) return;
        setSavingId(questionId);
        setSaveError(false);
        try {
            const body = await api("/academic/cq/mark-done", {
                method: "POST",
                body: JSON.stringify({ subject_code: subjectCode, chapter: Number(chapter), question_ids: [questionId] })
            });
            syncAcademicProgress(setUser, body.data.academicProgress);
            invalidateAcademic(subjectCode);
            if (body?.data) setSummary(body.data);
            setCompletedIds((current) => new Set(current).add(questionId));
        } catch {
            setSaveError(true);
        } finally {
            setSavingId(null);
        }
    };

    return (
        <div className="mx-auto max-w-5xl">
            <header className="mb-6 flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <p className="text-xs font-medium text-zinc-500">{subjectCode} · CQ অনুশীলন</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                        <span className="bangla-digits rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-sm font-semibold text-sky-400">অধ্যায় {formatBanglaNumber(chapter)}</span>
                        <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">{chapterTitle}</h1>
                    </div>
                    <p className="mt-2 text-sm text-violet-200">{pageTitle}</p>
                </div>
                <Link href={chapterHref} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-zinc-300 transition-colors hover:bg-white/10"><ArrowLeft size={14} /> টপিকগুলোতে ফিরে যান</Link>
            </header>
            {loadingSummary ? <LoadingState title="CQ অগ্রগতি প্রস্তুত হচ্ছে" detail="আপনার অগ্রগতি লোড করা হচ্ছে…" />
                : error ? <RequestErrorState title="CQ অগ্রগতি লোড করা যায়নি" detail="সংযোগে সাময়িক সমস্যা হয়েছে। আবার চেষ্টা করুন." onRetry={() => window.location.reload()} />
                    : (isGuest ? progressTotal > 0 : summary) ? <section className="mb-6 rounded-2xl border border-violet-400/20 bg-gradient-to-br from-violet-500/[.08] via-[#14161b] to-fuchsia-500/[.05] p-4 sm:p-5">
                        <div className="mb-3 flex items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-semibold text-white">{isGuest ? "প্রিভিউ অগ্রগতি" : isUnique ? "ইউনিক CQ অগ্রগতি" : "টপিকের অগ্রগতি"}</h2>
                                <p className="mt-1 text-xs text-zinc-400">সম্পন্ন {formatBanglaNumber(progressCompleted)} / {formatBanglaNumber(progressTotal)}</p>
                            </div>
                            <span className="rounded-full border border-violet-300/20 bg-violet-300/[.08] px-2.5 py-1 text-xs font-bold tabular-nums text-violet-200">{formatBanglaNumber(progressPercentage)}%</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-violet-950/70">
                            <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-300 transition-[width] duration-700" style={{ width: `${progressPercentage}%` }} />
                        </div>
                    </section> : null}
            {!isGuest && summary && <CqChapterAchievement completed={completedUniqueCount} total={completedUniqueTotal} />}
            {loadingSummary || error ? null : loadingQuestions ? <LoadingState title="CQ প্রশ্ন লোড হচ্ছে" detail="প্রশ্নগুলো আনা হচ্ছে…" />
                : questionError ? <RequestErrorState title="CQ প্রশ্ন লোড করা যায়নি" detail="আবার চেষ্টা করুন." onRetry={() => isGuest ? window.location.reload() : loadQuestions()} />
                    : questions.length === 0 ? <div className="rounded-2xl border border-white/10 bg-[#14161b] p-10 text-center text-zinc-400">এই নির্বাচনে কোনো CQ পাওয়া যায়নি।</div>
                        : isGuest ? (
                            <div className="space-y-4">
                                {teaserTotal > 0 && (
                                    <div className="rounded-2xl border border-violet-400/20 bg-violet-400/[.05] p-4 text-center sm:p-5">
                                        {guestTotals.total > 0 ? (
                                            <>
                                                <p className="text-sm font-semibold text-violet-200">
                                                    এই {isUnique ? "অধ্যায়ে" : "টপিকে"} মোট {formatBanglaNumber(guestTotals.total)}টি CQ আছে।
                                                </p>
                                                <p className="mt-1 text-xs text-violet-100/60">
                                                    নিচে {formatBanglaNumber(teaserTotal)}টি প্রিভিউ দেখানো হলো। বাকি {formatBanglaNumber(Math.max(0, guestTotals.total - teaserTotal))}টি অনুশীলন করতে লগ ইন করুন।
                                                </p>
                                            </>
                                        ) : (
                                            <p className="text-sm font-semibold text-violet-200">
                                                নিচে {formatBanglaNumber(teaserTotal)}টি CQ প্রিভিউ দেখানো হলো। সম্পূর্ণ তালিকা দেখতে লগ ইন করুন।
                                            </p>
                                        )}
                                    </div>
                                )}
                                {questions.map((question) => (
                                    <article key={question._id} className="rounded-2xl border border-white/10 bg-[#14161b] p-4 shadow-xl sm:p-6">
                                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                            <span className="text-xs text-zinc-400">{question.board || question.college || "প্রশ্ন"}{question.year ? ` · ${formatBanglaNumber(question.year)}` : ""}{question.question_number ? ` · ${question.question_number}` : ""}</span>
                                        </div>
                                        {question.context && (
                                            <div className="mb-4 rounded-xl border border-white/10 bg-white/[.03] p-4 text-zinc-300">
                                                <div className="mb-2 text-xs font-semibold text-zinc-500">উদ্দীপক</div>
                                                <McqContent value={question.context} />
                                            </div>
                                        )}
                                        {question.has_image && question.image?.url && (
                                            <img src={question.image.url} alt="প্রশ্নের চিত্র" className="mb-4 max-h-80 max-w-full rounded-xl bg-white p-2 object-contain" />
                                        )}
                                        <ol className="space-y-3">
                                            {question.questions.map((prompt, index) => (
                                                <li key={`${question._id}-${index}`} className="flex gap-3 rounded-xl border border-white/10 bg-[#191c23] p-3.5 text-zinc-100">
                                                    <span className="font-bold text-sky-300">{questionLabels[index] || formatBanglaNumber(index + 1)}. </span>
                                                    <div className="min-w-0 flex-1"><McqContent value={prompt} /></div>
                                                </li>
                                            ))}
                                        </ol>
                                        {question.answers && typeof question.answers === "object" && (
                                            <details className="mt-4 rounded-xl border border-white/10 bg-white/[.025]">
                                                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3.5 text-sm font-medium text-sky-200">উত্তর দেখুন <ChevronDown size={16} /></summary>
                                                <div className="space-y-3 border-t border-white/10 p-4">
                                                    {Object.entries(question.answers).map(([key, answer]) => (
                                                        <div key={key} className="flex min-w-0 gap-3 text-sm text-zinc-300">
                                                            <span className="shrink-0 font-semibold text-emerald-300">{key}</span>
                                                            <div className="min-w-0 flex-1 break-words"><McqContent value={answer} /></div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </details>
                                        )}
                                    </article>
                                ))}
                                <div className="relative mt-8 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1a1525] via-[#151720] to-[#1a1c24] p-6 text-center shadow-2xl sm:p-8">
                                    <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-500/20 blur-3xl" />
                                    <div className="relative">
                                        <h3 className="text-xl font-bold text-white sm:text-2xl">সম্পূর্ণ CQ অনুশীলন করুন</h3>
                                        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-300">
                                            লগ ইন করুন আরও CQ সমাধান করতে এবং আপনার অগ্রগতি ট্র্যাক করতে।
                                        </p>
                                        <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
                                            <Link href="/login" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4468c3] px-6 text-sm font-semibold text-white shadow-lg shadow-blue-900/30 transition hover:bg-[#5579d1]">লগ ইন করুন</Link>
                                            <Link href="/register" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-6 text-sm font-semibold text-zinc-200 transition hover:bg-white/[.08]">সাইন আপ করুন</Link>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <section>
                                <div role="group" aria-label="CQ ফিল্টার" className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-[#111318] p-1.5 sm:mb-5 sm:gap-2 sm:p-2">
                                    {questionFilters.map(({ id, label, count, icon: Icon }) => {
                                        const active = questionFilter === id;
                                        return (
                                            <button key={id} type="button" aria-pressed={active} onClick={() => setQuestionFilter(id)} className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-semibold transition sm:gap-2 sm:px-3 sm:text-sm ${active ? "border-sky-300/30 bg-sky-300/[.12] text-sky-100 shadow-[0_4px_18px_rgba(56,189,248,.09)]" : "border-transparent text-zinc-400 hover:bg-white/[.04] hover:text-white"}`}>
                                                <Icon size={15} className="shrink-0" />
                                                <span className="truncate">{label}</span>
                                                <span className={`bangla-digits rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${active ? "bg-sky-200/10 text-sky-100" : "bg-white/[.06] text-zinc-500"}`}>{formatBanglaNumber(count)}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                {visibleQuestions.length ? (
                                    <div className="space-y-4">
                                        {visibleQuestions.map((question) => {
                                            const done = questionIsDone(question);
                                            const answers = question.answers && typeof question.answers === "object" ? Object.entries(question.answers) : [];
                                            return (
                                                <article key={question._id} className="rounded-2xl border border-white/10 bg-[#14161b] p-4 shadow-xl sm:p-6">
                                                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                                        <span className="text-xs text-zinc-400">{question.board || question.college || "প্রশ্ন"}{question.year ? ` · ${formatBanglaNumber(question.year)}` : ""}{question.question_number ? ` · ${question.question_number}` : ""}</span>
                                                        {done ? (
                                                            <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-400/25 bg-gradient-to-r from-emerald-400/[.13] to-teal-400/[.08] px-3 py-1.5 text-xs font-semibold text-emerald-200 shadow-[0_0_16px_rgba(52,211,153,.08)]"><Check size={14} /> সম্পন্ন</span>
                                                        ) : (
                                                            <button type="button" onClick={() => markDone(question._id)} disabled={savingId !== null} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[.04] px-3 py-1.5 text-xs font-semibold text-white/75 transition hover:border-sky-300/25 hover:bg-sky-300/[.08] disabled:cursor-wait disabled:opacity-70">
                                                                {savingId === question._id ? <LoaderCircle size={14} className="animate-spin" /> : <BookOpenCheck size={14} />}
                                                                সম্পন্ন হিসেবে চিহ্নিত
                                                            </button>
                                                        )}
                                                    </div>
                                                    {question.context && <div className="mb-4 rounded-xl border border-white/10 bg-white/[.03] p-4 text-zinc-300"><div className="mb-2 text-xs font-semibold text-zinc-500">উদ্দীপক</div><McqContent value={question.context} /></div>}
                                                    {question.has_image && question.image?.url && <img src={question.image.url} alt="প্রশ্নের চিত্র" className="mb-4 max-h-80 max-w-full rounded-xl bg-white p-2 object-contain" />}
                                                    <ol className="space-y-3">
                                                        {question.questions.map((prompt, index) => <li key={`${question._id}-${index}`} className="flex gap-3 rounded-xl border border-white/10 bg-[#191c23] p-3.5 text-zinc-100"><span className="font-bold text-sky-300">{questionLabels[index] || formatBanglaNumber(index + 1)}. </span><div className="min-w-0 flex-1"><McqContent value={prompt} /></div></li>)}
                                                    </ol>
                                                    {answers.length > 0 && (
                                                        <details className="mt-4 rounded-xl border border-white/10 bg-white/[.025]">
                                                            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3.5 text-sm font-medium text-sky-200">উত্তর দেখুন <ChevronDown size={16} /></summary>
                                                            <div className="space-y-3 border-t border-white/10 p-4">
                                                                {answers.map(([key, answer]) => <div key={key} className="flex min-w-0 gap-3 text-sm text-zinc-300"><span className="shrink-0 font-semibold text-emerald-300">{key}</span><div className="min-w-0 flex-1 break-words"><McqContent value={answer} /></div></div>)}
                                                            </div>
                                                        </details>
                                                    )}
                                                </article>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="rounded-2xl border border-white/10 bg-[#14161b] p-8 text-center">
                                        <CheckCircle2 className="mx-auto text-emerald-300" size={28} />
                                        <p className="mt-3 font-semibold text-white">{questionFilter === "completed" ? "এখনো কোনো CQ সম্পন্ন হয়নি" : "সব CQ সম্পন্ন হয়েছে!"}</p>
                                        <p className="mt-1 text-sm text-zinc-500">অন্য ফিল্টার বেছে নিয়ে আরও প্রশ্ন দেখতে পারো।</p>
                                    </div>
                                )}
                            </section>
                        )}
            {saveError && <p role="alert" className="mt-4 text-sm text-rose-300">অনুরোধটি সম্পন্ন হয়নি। আবার চেষ্টা করুন.</p>}
            <ScrollToTopButton />
        </div>
    );
}