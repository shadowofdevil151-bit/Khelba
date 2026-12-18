"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, LoaderCircle, X, RotateCcw, AlertTriangle, CheckCircle2, LockKeyhole } from "lucide-react";
import { academyPapersForLevelSubject as mcqPapersForLevelSubject } from "@/lib/mcqData";
import { academyPapersForLevelSubject as cqPapersForLevelSubject } from "@/lib/cqData";
import { useAuth } from "@/hooks/useAuth";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useAnalytics } from "@/contexts/AnalyticsProvider";
import { cache, cacheKeys } from "@/lib/cache";
import SubjectArtwork from "@/features/academy/components/SubjectArtwork";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { educationStreams } from "@/lib/education";
import { api } from "@/lib/api";

const banglaSections = [
  { id: "prose", name: "গদ্য" },
  { id: "poem", name: "কবিতা" },
  { id: "extra", name: "সহপাঠ" }
];

function getChapterProgressRows(reportData, contentType) {
  const section = contentType === "cq" ? reportData?.cq : reportData?.mcq;
  return Array.isArray(section?.chapters) ? section.chapters : [];
}

function normalizeChapterProgress(row, contentType) {
  const chapterNumber = row?.chapter_number ?? row?.chapter ?? row?.chapter_no;
  if (chapterNumber == null) return null;
  const toCount = (...values) => {
    const value = values.find((item) => item !== undefined && item !== null);
    return Math.max(0, Number(value) || 0);
  };
  if (contentType === "cq") {
    const total = toCount(row.total_unique_cqs, row.total_unique_questions, row.total_questions, row.total);
    const completed = Math.min(total, toCount(
      row.completed_unique_cqs_count,
      row.completed_unique_questions_count,
      row.done_pool,
      row.done_questions
    ));
    return {
      chapterNumber: String(chapterNumber),
      completedQuestions: completed,
      wrongQuestions: 0,
      remainingQuestions: Math.max(0, total - completed),
      totalQuestions: total
    };
  }
  const total = toCount(
    row.total_questions,
    row.total_pool,
    row.question_count,
    row.total,
    (Number(row.right_pool) || 0) + (Number(row.wrong_pool) || 0) + (Number(row.remaining_pool) || 0)
  );
  const correct = Math.min(total, toCount(row.completed_questions, row.right_pool?.length, row.completed));
  const wrong = Math.min(total - correct, toCount(row.wrong_questions, row.wrong_pool?.length));
  return {
    chapterNumber: String(chapterNumber),
    completedQuestions: correct,
    wrongQuestions: wrong,
    remainingQuestions: Math.max(0, total - correct - wrong),
    totalQuestions: total
  };
}

// features/academy/pages/SubjectPage.jsx

// ... (keep all your imports exactly as they are)

export default function SubjectPage() {
  const { subject } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const isGuest = !user;
  const requireAuth = useRequireAuth();
  const { getSubjectReport, getCatalogStats, invalidateAcademic, resumeVersion, cache } = useAnalytics();

  const level = user?.profile?.education_level || "HSC";
  const profileStream = user?.profile?.education_stream || "SCIENCE";

  const urlStream = searchParams.get("stream")?.toUpperCase();
  const activeStream = urlStream || profileStream;

  const [contentType, setContentType] = useState("mcq");

  const papers = useMemo(() => {
    const getPapers = contentType === "cq" ? cqPapersForLevelSubject : mcqPapersForLevelSubject;
    return getPapers(subject, level, activeStream);
  }, [subject, level, activeStream, contentType]);

  // ✅ ALL useState hooks MUST be declared BEFORE any useEffect that uses them
  const [selectedPaper, setSelectedPaper] = useState(null);
  const [stream, setStream] = useState(profileStream);
  const [selectedSection, setSelectedSection] = useState("poem");
  const [practiceChapter, setPracticeChapter] = useState(null);
  const [startingPractice, setStartingPractice] = useState(false);
  const [batchSize, setBatchSize] = useState(10);
  const [chapterProgress, setChapterProgress] = useState({});
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressError, setProgressError] = useState(false);
  const [resettingChapter, setResettingChapter] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState("");

  // ✅ routePaper MUST be declared before the useEffect that references it
  const routePaper = papers.find((paper) => paper.shortCode === subject)?.paper;

  // ✅ Now it's safe to use routePaper and state setters in this useEffect
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const queryType = query.get("type");
    const lockedType = queryType === "cq" ? "cq" : "mcq";
    setContentType(lockedType);

    const queryPaper = Number(query.get("paper"));
    const initialPaper =
      papers.find((paper) => paper.paper === queryPaper) ||
      papers.find((paper) => paper.paper === routePaper) ||
      papers[0];

    setSelectedPaper(initialPaper?.paper ?? null);

    const queryStream = query.get("stream")?.toUpperCase();
    setStream(educationStreams.find((item) => item.value === queryStream)?.value || activeStream);
    setSelectedSection("poem");
  }, [papers, activeStream, routePaper, subject]);

  const activePaper =
    papers.find((paper) => paper.paper === selectedPaper) ||
    papers.find((paper) => paper.paper === routePaper) ||
    papers[0];

  // ... rest of the component stays EXACTLY the same ...
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const queryType = query.get("type");
    const lockedType = queryType === "cq" ? "cq" : "mcq";
    setContentType(lockedType);
    const queryPaper = Number(query.get("paper"));
    const initialPaper = papers.find((paper) => paper.paper === queryPaper)
      || papers.find((paper) => paper.paper === routePaper)
      || papers[0];
    setSelectedPaper(initialPaper?.paper ?? null);
    const queryStream = query.get("stream")?.toUpperCase();
    setStream(educationStreams.find((item) => item.value === queryStream)?.value || profileStream);
    setSelectedSection("poem");
  }, [papers, profileStream, routePaper, subject]);

  useEffect(() => {
    if (!activePaper?.code) {
      setChapterProgress({});
      setProgressLoading(false);
      setProgressError(false);
      return undefined;
    }
    if (isGuest) {
      setProgressLoading(true);
      setProgressError(false);
      getCatalogStats(activePaper.code)
        .then((data) => {
          const nextProgress = {};
          const mcqChapters = data?.mcq?.[activePaper.code]?.chapters || [];
          const cqChapters = data?.cq?.[activePaper.code]?.chapters || [];
          if (contentType === "mcq") {
            mcqChapters.forEach((ch) => {
              nextProgress[String(ch.chapter)] = {
                total_questions: ch.total_questions,
                completed_questions: 0,
                wrong_questions: 0,
                remaining_questions: ch.total_questions
              };
            });
          } else {
            // ✅ FIX: the render reads `total_questions` — map unique totals into that key.
            cqChapters.forEach(ch => {
              const total = Number(ch.total_unique_cqs) || Number(ch.total_cqs) || 0;
              nextProgress[String(ch.chapter)] = {
                total_questions: total,
                completed_questions: 0,
                wrong_questions: 0,
                remaining_questions: total
              };
            });
          }
          setChapterProgress(nextProgress);
        })
        .catch(() => setProgressError(true))
        .finally(() => setProgressLoading(false));
      return;
    }
    const cacheKey = cacheKeys.subjectReport(activePaper.code);
    const cachedMeta = cache.getWithMeta(cacheKey);
    if (cachedMeta && cachedMeta.data) {
      const rows = getChapterProgressRows(cachedMeta.data, contentType);
      if (Array.isArray(rows)) {
        const nextProgress = {};
        rows.forEach((row) => {
          const normalized = normalizeChapterProgress(row, contentType);
          if (!normalized) return;
          nextProgress[normalized.chapterNumber] = {
            completed_questions: normalized.completedQuestions,
            wrong_questions: normalized.wrongQuestions,
            remaining_questions: normalized.remainingQuestions,
            total_questions: normalized.totalQuestions
          };
        });
        setChapterProgress(nextProgress);
        setProgressError(false);
        if (cachedMeta.isStale) {
          getSubjectReport(activePaper.code, {
            staleWhileRevalidate: true,
            onRevalidate: (freshData) => {
              const rows = getChapterProgressRows(freshData, contentType);
              if (Array.isArray(rows)) {
                const nextProgress = {};
                rows.forEach((row) => {
                  const normalized = normalizeChapterProgress(row, contentType);
                  if (!normalized) return;
                  nextProgress[normalized.chapterNumber] = {
                    completed_questions: normalized.completedQuestions,
                    wrong_questions: normalized.wrongQuestions,
                    remaining_questions: normalized.remainingQuestions,
                    total_questions: normalized.totalQuestions
                  };
                });
                setChapterProgress(nextProgress);
              }
            }
          }).catch(() => { });
        }
        setProgressLoading(false);
        return;
      }
    }
    setChapterProgress({});
    setProgressLoading(true);
    setProgressError(false);
    getSubjectReport(activePaper.code)
      .then((reportData) => {
        const rows = getChapterProgressRows(reportData, contentType);
        if (!Array.isArray(rows)) {
          throw new Error("Invalid subject report response");
        }
        const nextProgress = {};
        rows.forEach((row) => {
          const normalized = normalizeChapterProgress(row, contentType);
          if (!normalized) return;
          nextProgress[normalized.chapterNumber] = {
            completed_questions: normalized.completedQuestions,
            wrong_questions: normalized.wrongQuestions,
            remaining_questions: normalized.remainingQuestions,
            total_questions: normalized.totalQuestions
          };
        });
        setChapterProgress(nextProgress);
      })
      .catch(() => {
        setProgressError(true);
      })
      .finally(() => {
        setProgressLoading(false);
      });
  }, [activePaper?.code, contentType, getSubjectReport, getCatalogStats, resumeVersion, cache, isGuest]);

  useEffect(() => {
    if (practiceChapter === null) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && !startingPractice) setPracticeChapter(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [practiceChapter, startingPractice]);

  const selectPaper = (paper) => {
    setSelectedPaper(paper.paper);
    setSelectedSection("poem");
    window.history.replaceState(null, " ", `/academy/${subject}?type=${contentType}&stream=${stream.toLowerCase()}&paper=${paper.paper}`);
  };

  if (!activePaper) return <div className="panel p-10 text-center">বিষয়টি পাওয়া যায়নি।</div>;
  const returnUrl = `/academy?type=${contentType}`;
  const chapterEntries = activePaper.chapters.map((chapter, index) => ({
    chapter,
    index: activePaper.chapterNumbers[index] ?? index + 1,
    section: activePaper.chapterSections?.[index] || null
  }));
  const isBanglaFirstPaper = activePaper.shortCode === "BNG" && activePaper.paper === 1;
  const visibleChapterEntries = isBanglaFirstPaper
    ? chapterEntries.filter((entry) => entry.section === selectedSection)
    : chapterEntries;
  const availableChapterEntries = visibleChapterEntries;
  const selectedChapter = chapterEntries.find((entry) => entry.index === practiceChapter);
  const startPractice = () => {
    if (practiceChapter === null || startingPractice) return;
    setStartingPractice(true);
    if (isGuest) {
      router.push(`/academy/${activePaper.shortCode}/${practiceChapter}?stream=${stream.toLowerCase()}&paper=${activePaper.paper}`);
      return;
    }
    router.push(`/academy/${activePaper.shortCode}/${practiceChapter}?stream=${stream.toLowerCase()}&paper=${activePaper.paper}&size=${batchSize}`);
  };
  const handleResetChapter = async () => {
    if (resettingChapter === null || resetting) return;
    setResetting(true);
    setResetError("");
    try {
      await api("/academic/reset", {
        method: "POST",
        body: JSON.stringify({
          subject_code: activePaper.code,
          chapters: [resettingChapter]
        })
      });
      invalidateAcademic(activePaper.code);
      const reportData = await getSubjectReport(activePaper.code, { forceRefresh: true });
      const rows = getChapterProgressRows(reportData, contentType);
      if (Array.isArray(rows)) {
        const nextProgress = {};
        rows.forEach((row) => {
          const normalized = normalizeChapterProgress(row, contentType);
          if (!normalized) return;
          nextProgress[normalized.chapterNumber] = {
            completed_questions: normalized.completedQuestions,
            wrong_questions: normalized.wrongQuestions,
            remaining_questions: normalized.remainingQuestions,
            total_questions: normalized.totalQuestions
          };
        });
        setChapterProgress(nextProgress);
      }
      setResettingChapter(null);
    } catch (err) {
      setResetError(err.message || "অধ্যায় রিসেট করা যায়নি।");
    } finally {
      setResetting(false);
    }
  };
  const handleWrongReviewClick = (chapterIndex) => {
    requireAuth(() => {
      router.push(`/academy/${activePaper.shortCode}/${chapterIndex}/wrong?stream=${stream.toLowerCase()}&paper=${activePaper.paper}`);
    });
  };
  const handleResetClick = (chapterIndex) => {
    requireAuth(() => {
      setResettingChapter(chapterIndex);
    });
  };

  return (
    <>
      <header className={`academy-subject-card academy-subject-card-${activePaper.shortCode} group relative isolate mb-6 overflow-hidden rounded-2xl border border-white/10 border-t p-4 sm:p-7`}>
        <SubjectArtwork code={activePaper.shortCode} variant="academy" />
        <div className="relative z-10 flex min-h-28 items-start">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold text-white sm:text-3xl">{activePaper.name}</h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">বিষয়ভিত্তিক অধ্যায় থেকে অনুশীলন বেছে নিন।</p>
            <Link href={returnUrl} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:bg-white/10 sm:min-h-0">
              <ArrowLeft size={16} /> Back
            </Link>
          </div>
        </div>
      </header>
      {papers.length > 1 && (
        <section aria-label="পত্র বেছে নিন" className="mb-6 grid grid-cols-2 gap-2 sm:gap-4">
          {papers.map((paper) => {
            const active = paper.paper === activePaper.paper;
            const paperLabel = paper.paper === 1 ? "১ম" : "২য়";
            return (
              <button key={paper.code} type="button" aria-pressed={active} onClick={() => selectPaper(paper)}
                className={`flex min-h-14 items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors sm:min-h-[76px] sm:gap-3 sm:px-4 sm:py-3 ${active ? "border-cyan-500/60 bg-[#161b22] text-white shadow-[0_0_20px_rgba(6,182,212,0.12)]" : "border-white/10 bg-[#14161b] text-zinc-400 hover:border-white/20"}`}>
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-bold sm:h-10 sm:w-10 ${active ? "bg-cyan-500/20 text-cyan-400" : "bg-white/5 text-zinc-500"}`}>{paperLabel}</span>
                <span className="font-semibold">{paperLabel} পত্র</span>
              </button>
            );
          })}
        </section>
      )}
      {isBanglaFirstPaper && (
        <section aria-label="বাংলা প্রথম পত্রের বিভাগ" className="mb-6 flex flex-wrap gap-2">
          {banglaSections.map(({ id, name }) => {
            const active = selectedSection === id;
            const sectionChapter = selectedPaper?.chapterSections?.findIndex((section) => section === id) ?? -1;
            return (
              <button key={id} type="button" aria-pressed={active} disabled={sectionChapter < 0} onClick={() => { if (sectionChapter < 0) return; setSelectedSection(id); }}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 sm:px-4 sm:py-2 sm:text-sm ${active ? "border-sky-200/35 bg-sky-200/[.12] text-sky-50" : "border-white/10 text-white/65 hover:border-white/20 hover:text-white"}`}>
                {name}
              </button>
            );
          })}
        </section>
      )}
      <div id="chapters" className="mb-4 hidden sm:flex items-center justify-between gap-3">
        <div>
          <div className="eyebrow">পাঠ্যক্রম</div>
          <h2 className="mt-1 font-serif text-2xl text-white">সব অধ্যায়</h2>
        </div>
        <span className="bangla-digits rounded-full bg-white/5 px-2.5 py-1 text-xs text-zinc-400">{formatBanglaNumber(availableChapterEntries.length)}টি অধ্যায়</span>
      </div>
      <div className="grid gap-3">
        {availableChapterEntries.map(({ chapter, index }, visibleIndex) => {
          const displayIndex = isBanglaFirstPaper ? visibleIndex + 1 : index;
          const progress = chapterProgress[String(index)];
          const totalQuestions = Math.max(0, Number(progress?.total_questions) || 0);
          const completedQuestions = Math.min(totalQuestions, Math.max(0, Number(progress?.completed_questions) || 0));
          const wrongQuestions = Math.min(totalQuestions - completedQuestions, Math.max(0, Number(progress?.wrong_questions) || 0));
          const remainingQuestions = Math.max(0, totalQuestions - completedQuestions - wrongQuestions);
          const answeredQuestions = completedQuestions + wrongQuestions;
          const progressPercentage = totalQuestions > 0
            ? Math.min(100, Math.round(((contentType === "mcq" ? answeredQuestions : completedQuestions) / totalQuestions) * 100))
            : 0;
          const isChapterCompleted = totalQuestions > 0 && (
            contentType === "mcq"
              ? answeredQuestions === totalQuestions
              : completedQuestions === totalQuestions
          );
          return (
            <article
              key={`${activePaper.code}-${index}`}
              className={`relative flex flex-col gap-3 rounded-xl border p-3.5 transition-all sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-4 ${isChapterCompleted
                ? "border-emerald-400/25 bg-gradient-to-br from-emerald-500/[0.08] via-[#14161b] to-emerald-400/[0.03] shadow-[0_0_20px_rgba(16,185,129,0.12)] hover:border-emerald-400/35 hover:shadow-[0_0_24px_rgba(16,185,129,0.18)]"
                : "border-white/10 bg-[#14161b] hover:border-white/20 hover:bg-[#191c23]"
                }`}
            >
              {isChapterCompleted && (
                <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-200 sm:right-3 sm:top-3 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[10px]">
                  <CheckCircle2 size={11} className="sm:size-3" />
                  <span>সম্পন্ন</span>
                </div>
              )}
              <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                <span className={`bangla-digits grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 text-xs font-bold sm:h-11 sm:w-11 sm:text-sm ${isChapterCompleted
                  ? "border-emerald-300/80 bg-gradient-to-br from-emerald-400/50 to-teal-500/40 text-emerald-50 shadow-[0_0_20px_rgba(52,211,153,0.5)]"
                  : "border-white/10 bg-white/5 text-zinc-300"
                  }`}>
                  {formatBanglaNumber(String(displayIndex).padStart(2, "0"))}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mt-3 w-full max-w-md">
                    <div className="mb-1.5 flex items-center gap-2">
                      <h3 className={`text-[15px] font-medium leading-6 sm:text-[20px] ${isChapterCompleted ? "text-emerald-50" : "text-zinc-100"}`}>
                        {chapter}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div
                        role="progressbar"
                        aria-label={`${chapter} progress`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={progressPercentage}
                        aria-valuetext={contentType === "mcq"
                          ? `${answeredQuestions} of ${totalQuestions} answered`
                          : `${completedQuestions} of ${totalQuestions} unique questions completed`}
                        className={`flex h-2.5 flex-1 overflow-hidden rounded-full shadow-inner ${isChapterCompleted
                          ? "bg-emerald-900/40"
                          : contentType === "cq"
                            ? "bg-violet-950/60"
                            : "bg-white/10"
                          }`}
                      >
                        {contentType === "mcq" ? (
                          <>
                            <div className="h-full bg-emerald-400 transition-[width] duration-700 ease-out" style={{ width: `${progressLoading || progressError || !progress ? 0 : (completedQuestions / Math.max(1, totalQuestions)) * 100}%` }} />
                            <div className="h-full bg-rose-500 transition-[width] duration-700 ease-out" style={{ width: `${progressLoading || progressError || !progress ? 0 : (wrongQuestions / Math.max(1, totalQuestions)) * 100}%` }} />
                            <div className="h-full bg-zinc-700 transition-[width] duration-700 ease-out" style={{ width: `${progressLoading || progressError || !progress ? 100 : (remainingQuestions / Math.max(1, totalQuestions)) * 100}%` }} />
                          </>
                        ) : (
                          <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400 shadow-[0_0_12px_rgba(192,132,252,.3)] transition-[width] duration-700 ease-out" style={{ width: `${progressLoading || progressError || !progress ? 0 : progressPercentage}%` }} />
                        )}
                      </div>
                      <span className={`shrink-0 text-xs font-semibold tabular-nums ${isChapterCompleted ? "text-emerald-200" : contentType === "cq" ? "text-violet-300" : "text-zinc-300"}`}>
                        {progressLoading
                          ? "0"
                          : progressError || !progress
                            ? "0 / 0"
                            : `${formatBanglaNumber(contentType === "mcq" ? answeredQuestions : completedQuestions)} / ${formatBanglaNumber(totalQuestions)}`}
                      </span>
                    </div>
                    {contentType === "mcq" ? (
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-zinc-400">
                        {[
                          ["bg-emerald-400", "সঠিক", completedQuestions],
                          ["bg-rose-500", "ভুল", wrongQuestions],
                          ["bg-zinc-600", "বাকি", remainingQuestions]
                        ].map(([color, label, count]) => (
                          <span key={label} className="inline-flex items-center gap-1">
                            <span aria-hidden="true" className={`h-2 w-2 rounded-[2px] ${color}`} />
                            <span>{label}</span>
                            <span className="bangla-digits font-semibold tabular-nums text-zinc-200">
                              {progressLoading ? "0" : progressError || !progress ? "0" : formatBanglaNumber(count)}
                            </span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-[10px] text-zinc-400">
                        {progressLoading
                          ? "ইউনিক CQ অগ্রগতি লোড হচ্ছে..."
                          : progressError
                            ? "অগ্রগতির তথ্য লোড করা যায়নি"
                            : !progress
                              ? "অগ্রগতির তথ্য নেই"
                              : totalQuestions === 0
                                ? "এই অধ্যায়ে কোনো ইউনিক CQ নেই"
                                : isGuest
                                  ? `${formatBanglaNumber(totalQuestions)}টি ইউনিক CQ — অনুশীলন করতে লগ ইন করুন`
                                  : `${formatBanglaNumber(completedQuestions)} / ${formatBanglaNumber(totalQuestions)}টি ইউনিক CQ সম্পন্ন`}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              {contentType === "mcq" ? (
                <div className="flex shrink-0 gap-1.5 border-t border-white/[0.06] pt-3 sm:gap-2 sm:border-0 sm:pt-0">
                  <button type="button" onClick={() => { setStartingPractice(false); setPracticeChapter(index); }} className="flex-1 min-w-0 inline-flex h-10 items-center justify-center gap-1 rounded-lg bg-[#0058a0] px-1 text-xs font-semibold text-[#d6d6d6] shadow-sm transition-colors hover:bg-[#00498a] sm:h-auto sm:gap-1.5 sm:px-4 sm:text-sm whitespace-nowrap">
                    অনুশীলন <ArrowRight size={15} />
                  </button>
                  {isGuest ? (
                    <Link
                      href={`/academy/${activePaper.shortCode}/${index}?stream=${stream.toLowerCase()}&paper=${activePaper.paper}`}
                      className="flex-1 min-w-0 inline-flex h-10 items-center justify-center gap-1 rounded-lg border border-sky-500/30 bg-sky-600/10 px-1 text-xs font-medium text-sky-300 transition-colors hover:bg-sky-500/20 sm:h-auto sm:px-3.5 sm:text-sm whitespace-nowrap"
                    >
                      সব প্রশ্ন <ArrowRight size={13} />
                    </Link>
                  ) : (
                    <Link
                      href={`/academy/${activePaper.shortCode}/${index}/all?stream=${stream.toLowerCase()}&paper=${activePaper.paper}`}
                      className="flex-1 min-w-0 inline-flex h-10 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-600/10 px-1 text-xs font-medium text-sky-300 transition-colors hover:bg-sky-500/20 sm:h-auto sm:px-3.5 sm:text-sm whitespace-nowrap"
                    >
                      সব প্রশ্ন
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => handleWrongReviewClick(index)}
                    className={`flex-1 min-w-0 inline-flex h-10 items-center justify-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-1 text-xs font-medium transition-colors sm:h-auto sm:px-3.5 sm:text-sm whitespace-nowrap ${isGuest ? "text-rose-400/60 hover:bg-rose-500/15" : "text-rose-400 hover:bg-rose-500/20"}`}
                    title={isGuest ? "লগ ইন করুন ভুল উত্তর দেখতে" : "ভুল উত্তর দেখুন"}
                  >
                    {isGuest && <LockKeyhole size={12} />}
                    <span>ভুল উত্তর</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResetClick(index)}
                    className={`inline-flex h-10 items-center justify-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-1 text-xs font-medium transition-colors sm:h-auto sm:px-3.5 sm:text-sm ${isGuest ? "text-amber-400/60 hover:bg-amber-500/15" : "text-amber-400 hover:bg-amber-500/20"}`}
                    title={isGuest ? "লগ ইন করুন অগ্রগতি রিসেট করতে" : answeredQuestions === 0 ? "এই অধ্যায়ে এখনো কোনো MCQ অনুশীলন করা হয়নি" : "অধ্যায় রিসেট করুন"}
                  >
                    <RotateCcw size={16} className="sm:size-[15px]" />
                    <span className="hidden sm:inline">রিসেট</span>
                  </button>
                </div>
              ) : (
                <Link
                  href={`/academy/${activePaper.shortCode}/${index}/cq?stream=${stream.toLowerCase()}&paper=${activePaper.paper}`}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1 rounded-lg bg-[#1a347c] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1d41a3] sm:text-sm"
                >
                  CQ দেখুন <ArrowRight size={15} />
                </Link>
              )}
            </article>
          );
        })}
      </div>
      {practiceChapter !== null && (
        <div role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !startingPractice) setPracticeChapter(null);
        }} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-busy={startingPractice} aria-labelledby="practice-modal-title" className="w-full max-w-lg rounded-2xl border border-white/10 border-t-2 border-t-sky-500/60 bg-[#14161b] p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[.18em] text-sky-300">অনুশীলন প্রস্তুতি</p>
                <h2 id="practice-modal-title" className="mt-2 text-xl font-bold text-white">{selectedChapter?.chapter || "অধ্যায়"}</h2>
                <p className="mt-1 text-sm text-zinc-400">কয়টি প্রশ্ন দিয়ে শুরু করবেন?</p>
              </div>
              <button type="button" onClick={() => setPracticeChapter(null)} disabled={startingPractice} aria-label="বন্ধ করুন" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 disabled:cursor-wait disabled:opacity-40 sm:h-auto sm:w-auto sm:p-2">
                <X size={18} />
              </button>
            </div>
            <div className="mt-6 grid grid-cols-4 gap-2 sm:gap-3">
              {[5, 10, 20, 50].map((value) => (
                <button key={value} type="button" disabled={startingPractice} aria-pressed={batchSize === value} onClick={() => setBatchSize(value)} className={`relative rounded-xl py-3 transition-all disabled:cursor-wait disabled:opacity-60 ${batchSize === value ? "border-2 border-sky-400 bg-sky-500/15 text-white shadow-[0_0_20px_rgba(56,189,248,0.18)]" : "border border-white/10 bg-[#191c23] text-zinc-300 hover:border-white/25"}`}>
                  {batchSize === value && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,.9)]" />}
                  <span className="bangla-digits block text-xl font-bold">{formatBanglaNumber(value)}</span>
                  <span className="mt-1 block text-xs text-zinc-400">টি প্রশ্ন</span>
                </button>
              ))}
            </div>
            <button type="button" onClick={startPractice} disabled={startingPractice} aria-busy={startingPractice} className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 py-3.5 font-semibold text-white shadow-lg shadow-blue-900/30 transition-all hover:bg-blue-600 disabled:cursor-wait disabled:opacity-70">
              {startingPractice ? (
                <span role="status" aria-live="polite" className="flex items-center gap-2">
                  <LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" />অনুশীলন লোড হচ্ছে…
                </span>
              ) : (
                <>অনুশীলন শুরু করুন <ArrowRight size={17} /></>
              )}
            </button>
          </section>
        </div>
      )}
      {resettingChapter !== null && (
        <div role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !resetting) setResettingChapter(null);
        }} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
          <section role="alertdialog" aria-modal="true" aria-labelledby="reset-chapter-title" className="w-full max-w-md rounded-2xl border border-rose-300/20 bg-[#191a20] p-5 shadow-[0_24px_80px_rgba(0,0,0,.6)] sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-rose-300/20 bg-rose-300/[.08] text-rose-200">
                <AlertTriangle size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="reset-chapter-title" className="font-semibold text-white">এই অধ্যায়ের অগ্রগতি রিসেট করবেন?</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-400">
                  এই অধ্যায়ের সব সঠিক ও ভুল উত্তরের রেকর্ড মুছে যাবে। এটি ফিরিয়ে আনা যাবে না।
                </p>
              </div>
              <button type="button" onClick={() => setResettingChapter(null)} disabled={resetting} aria-label="বন্ধ করুন" className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-white/[.06] hover:text-white disabled:opacity-50">
                <X size={17} />
              </button>
            </div>
            {resetError && <p role="alert" className="mt-3 text-sm text-rose-300">{resetError}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setResettingChapter(null)} disabled={resetting} className="min-h-10 rounded-xl border border-white/10 px-4 text-sm font-medium text-zinc-300 transition hover:bg-white/[.05] disabled:opacity-50">বাতিল</button>
              <button type="button" onClick={handleResetChapter} disabled={resetting} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-300/25 bg-rose-400/[.12] px-4 text-sm font-semibold text-rose-100 transition hover:bg-rose-400/[.2] disabled:opacity-60">
                {resetting && <LoaderCircle size={15} className="animate-spin" />}হ্যাঁ, রিসেট করো
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}