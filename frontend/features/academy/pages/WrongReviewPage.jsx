"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, ShieldCheck, Lightbulb, ChevronDown } from "lucide-react";
import LoadingState from "@/components/LoadingState";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useAnalytics } from "@/contexts/AnalyticsProvider";
import { academyChapterTitle, academyPapersForLevelSubject, academySubjectCodeForPaper } from "@/lib/mcqData";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { McqOptionBody, McqPrompt, McqContent } from "@/features/academy/components/McqQuestionContent";
import ScrollToTopButton from "@/features/academy/components/ScrollToTopButton";
import { syncAcademicProgress } from "@/features/academic/lib/academicLevel";

const keys = ["ক", "খ", "গ", "ঘ"];
const compactOptionLength = 12;

function isCompactOptionSet(options) {
  if (!Array.isArray(options) || options.length === 0) return false;
  return options.every((option) => option != null && String(option).replace(/\s+/g, " ").trim().length <= compactOptionLength);
}

export default function WrongReview() {
  const { subject, chapter } = useParams();
  const { user, setUser } = useAuth();
  const { invalidateAcademic } = useAnalytics();
  const level = user?.profile?.education_level || "HSC";
  const profileStream = user?.profile?.education_stream || "SCIENCE";
  const [subjectCode, setSubjectCode] = useState(subject);
  const papers = useMemo(() => academyPapersForLevelSubject(subject, level, profileStream), [subject, level, profileStream]);
  const info = useMemo(() => papers.find((paper) => paper.code === subjectCode) || papers[0], [papers, subjectCode]);
  const chapterTitle = academyChapterTitle(subjectCode, chapter, level) || "অধ্যায়ের অনুশীলন";
  const [items, setItems] = useState([]);
  const [feedback, setFeedback] = useState({});
  const [showAnswers, setShowAnswers] = useState({});
  const [pending, setPending] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async (signal, requestedSubjectCode = subjectCode) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        subject_code: requestedSubjectCode,
        chapter: String(chapter),
        randomize: "true"
      });
      const body = await api(`/academic/wrong-questions?${params}`, { signal });
      if (signal?.aborted) return;
      setItems(body.data.questions || []);
      setFeedback({});
      setShowAnswers({});
    } catch (requestError) {
      if (requestError.name === "AbortError") return;
      if (requestError.status === 404) {
        setItems([]);
        return;
      }
      setError(requestError.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams(window.location.search);
    const requestedSubjectCode = academySubjectCodeForPaper(subject, query.get("paper"), level, profileStream);
    setSubjectCode(requestedSubjectCode);
    load(controller.signal, requestedSubjectCode);
    return () => controller.abort();
  }, [subject, chapter, level, profileStream]);

  const answerQuestion = async (item, answer) => {
    if (pending[item._id] || feedback[item._id]?.correct) return;
    setPending((current) => ({ ...current, [item._id]: true }));
    setError("");
    try {
      const body = await api("/academic/submit-answer", {
        method: "POST",
        body: JSON.stringify({
          subject_code: subjectCode,
          chapter: Number(chapter),
          answers: [{ question_id: item._id, answer }]
        })
      });
      syncAcademicProgress(setUser, body.data.academicProgress);
      invalidateAcademic(subjectCode);
      const result = body.data.results[0];
      setFeedback((current) => ({ ...current, [item._id]: result }));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setPending((current) => ({ ...current, [item._id]: false }));
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6 flex flex-col gap-5 border-b border-white/10 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-medium text-zinc-500">{info?.name || info?.shortName || subject} · ভুল উত্তর</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="bangla-digits rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-sm font-semibold text-sky-400">অধ্যায় {formatBanglaNumber(chapter)}</span>
            <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">{chapterTitle}</h1>
          </div>
        </div>
        <div className="flex flex-wrap justify-between px-1 items-center gap-2 lg:justify-end">
          <Link href={`/academy/${subject}?type=mcq&paper=${new URLSearchParams(typeof window === "undefined" ? "" : window.location.search).get("paper") || "1"}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-zinc-300 transition-colors hover:bg-white/10 sm:min-h-0"><ArrowLeft size={14} /> ফিরে যান</Link>
          {!loading && <p className="bangla-digits mr-1 text-xs text-zinc-400">ভুল প্রশ্ন {formatBanglaNumber(items.length)}টি</p>}
        </div>
      </header>

      {error && (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-red-200">
          <span>{error}</span>
          <button type="button" onClick={() => load()} className="rounded-lg border border-red-200/20 bg-red-200/10 px-3 py-1.5 text-xs font-medium text-red-100 transition hover:bg-red-200/15">আবার চেষ্টা করুন</button>
        </div>
      )}

      {loading ? (
        <LoadingState title="ভুল প্রশ্নগুলো খুঁজে আনা হচ্ছে" detail="প্রশ্নগুলো প্রতিবার নতুনভাবে সাজানো হচ্ছে…" />
      ) : items.length > 0 ? (
        <div className="space-y-4">
          {items.map((item, index) => {
            const result = feedback[item._id];
            const isPending = Boolean(pending[item._id]);
            const compactOptions = isCompactOptionSet(item.options);
            const revealed = Boolean(result) || Boolean(showAnswers[item._id]);
            const correctKey = result?.correct_answer || item.correct_answer;
            const wrongKey = result ? (result.correct ? null : result.selected_answer) : item.selected_answer;
            const userSelection = result?.selected_answer;

            return (
              <article key={item._id} className="rounded-2xl border border-white/10 bg-[#14161b] p-4 shadow-xl sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="bangla-digits grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-sky-500/30 bg-sky-500/15 text-xs font-bold text-sky-400">{formatBanglaNumber(index + 1)}</span>
                  <span className="bangla-digits rounded-md border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-amber-200 sm:rounded-md sm:border-white/10 sm:bg-white/5 sm:px-2.5 sm:py-1 sm:text-xs sm:font-normal sm:tracking-normal sm:text-zinc-400">{item.board || "প্রশ্ন"}{item.year ? ` ${formatBanglaNumber(item.year)}` : ""}</span>
                </div>
                <div className="mb-5"><McqPrompt question={item} /></div>
                <div className={`grid gap-2.5 sm:gap-3 md:grid-cols-2 ${compactOptions ? "grid-cols-2" : "grid-cols-1"}`}>
                  {keys.map((key, optionIndex) => {
                    if (item.options?.[optionIndex] === undefined) return null;
                    const isCorrect = revealed && key === correctKey;
                    const isWrong = revealed && wrongKey === key && key !== correctKey;
                    const isUserSelection = Boolean(result) && userSelection === key;
                    const status = isCorrect ? "correct" : isWrong ? "incorrect" : "selected";
                    const className = isCorrect ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-100" : isWrong ? "border-rose-500/50 bg-rose-500/10 text-rose-100" : "border-white/10 bg-[#191c23] text-zinc-200 hover:border-white/25 hover:bg-[#1f232c]";
                    return (
                      <button key={key} type="button" aria-pressed={isUserSelection} disabled={isPending || result?.correct} onClick={() => answerQuestion(item, key)} className={`flex min-h-[48px] min-w-0 items-center gap-3 rounded-xl border p-3.5 text-left transition-colors duration-100 disabled:cursor-default ${className}`}>
                        <McqOptionBody value={item.options[optionIndex]} label={key} selected={isCorrect || isWrong} status={status} />
                      </button>
                    );
                  })}
                </div>

                {/* 🚀 EXPLANATION: Visible in wrong review to help learning, with proper Markdown rendering */}
                {item.explanation?.trim() && (
                  <details className="group mt-4 rounded-xl border border-sky-500/20 bg-sky-500/[.05] p-4 transition-colors hover:bg-sky-500/[.08]">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-sky-200 outline-none select-none">
                      <span className="flex items-center gap-2">
                        <Lightbulb size={16} />
                        ব্যাখ্যা দেখুন
                      </span>
                      <ChevronDown size={16} className="transition-transform duration-200 group-open:rotate-180" />
                    </summary>
                    <div className="mt-3 text-sm leading-relaxed text-sky-100/80">
                      <McqContent value={item.explanation} />
                    </div>
                  </details>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  {!result && (
                    <button type="button" aria-expanded={Boolean(showAnswers[item._id])} onClick={() => setShowAnswers((current) => ({ ...current, [item._id]: !current[item._id] }))} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-sky-400/20 bg-sky-400/[.07] px-3 py-2 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-400/[.12] sm:min-h-0">
                      {showAnswers[item._id] ? <EyeOff size={15} /> : <Eye size={15} />} {showAnswers[item._id] ? "উত্তর লুকান" : "আগের ও সঠিক উত্তর"}
                    </button>
                  )}
                  {isPending && <span className="text-xs text-sky-200 animate-pulse">উত্তর সংরক্ষণ হচ্ছে…</span>}
                  {result && <span className={`text-xs ${result.correct ? "text-emerald-300" : "text-rose-300"}`}>{result.correct ? "সঠিক—প্রশ্নটি ভুলের তালিকা থেকে সরানো হয়েছে।" : "ভুল—আবার চেষ্টা করুন।"}</span>}
                </div>
              </article>
            );
          })}
        </div>
      ) : error ? null : (
        <div className="flex min-h-[calc(100dvh-16rem)] items-center justify-center py-6">
          <section className="mx-auto w-full max-w-lg rounded-2xl border border-emerald-500/25 bg-[#14161b] p-10 text-center shadow-[0_0_30px_rgba(16,185,129,0.08)] sm:p-12">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400"><ShieldCheck size={26} /></div>
            <h2 className="text-2xl font-bold text-white">কোনো ভুল উত্তর নেই!</h2>
            <p className="mt-1.5 text-sm text-zinc-400">সব প্রশ্নের সঠিক উত্তর দিয়েছ!</p>
          </section>
        </div>
      )}
      <ScrollToTopButton />
    </div>
  );
}