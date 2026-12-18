"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Lightbulb, ChevronDown, LogIn, Check, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { McqOptionBody, McqPrompt, McqContent } from "@/features/academy/components/McqQuestionContent";
import LoadingState from "@/components/LoadingState";
import RequestErrorState from "@/components/RequestErrorState";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { academyChapterTitle, academyPapersForLevelSubject, academySubjectCodeForPaper } from "@/lib/mcqData";
import ScrollToTopButton from "@/features/academy/components/ScrollToTopButton";

const ANSWERS = ["ক", "খ", "গ", "ঘ"];

export default function PracticePage() {
    const { subject, chapter } = useParams();
    const searchParams = useSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const isGuest = !user;

    const level = user?.profile?.education_level || "HSC";
    const profileStream = user?.profile?.education_stream || "SCIENCE";
    
    const paperParam = searchParams.get("paper") || "1";
    const subjectCode = academySubjectCodeForPaper(subject, paperParam, level, profileStream);
    const chapterTitle = academyChapterTitle(subjectCode, chapter, level) || "অধ্যায়ের অনুশীলন";

    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    
    // feedback maps questionId -> { selected, correct, correctAnswer }
    const [feedback, setFeedback] = useState({});

    useEffect(() => {
        const controller = new AbortController();
        const load = async () => {
            setLoading(true);
            setError("");
            setQuestions([]);
            setFeedback({});
            try {
                const params = new URLSearchParams({
                    subject_code: subjectCode,
                    chapter: String(chapter),
                    type: "mcq",
                    limit: "10"
                });
                const body = await api(`/public/academic/teaser?${params}`, { signal: controller.signal });
                const teaserQuestions = Array.isArray(body.data) ? body.data : [];
                setQuestions(teaserQuestions);
            } catch (err) {
                if (err.name !== "AbortError") {
                    setError(err.message || "প্রশ্ন লোড করা যায়নি।");
                }
            } finally {
                setLoading(false);
            }
        };
        load();
        return () => controller.abort();
    }, [subjectCode, chapter]);

    const handleAnswer = (questionId, answerKey, correctAnswer) => {
        if (feedback[questionId]) return; // Already answered
        const isCorrect = answerKey === correctAnswer;
        setFeedback(prev => ({
            ...prev,
            [questionId]: { selected: answerKey, correct: isCorrect, correctAnswer }
        }));
    };

    const answeredCount = Object.keys(feedback).length;
    const correctCount = Object.values(feedback).filter(f => f.correct).length;

    if (loading) {
        return <LoadingState title="প্রশ্ন প্রস্তুত হচ্ছে" detail="একটু অপেক্ষা করুন…" />;
    }

    if (error && questions.length === 0) {
        return <RequestErrorState title="প্রশ্ন লোড করা যায়নি" detail={error} onRetry={() => window.location.reload()} />;
    }

    if (questions.length === 0) {
        return (
            <div className="mx-auto max-w-3xl py-10 text-center">
                <h2 className="text-2xl font-bold text-white">এই অধ্যায়ে কোনো প্রশ্ন পাওয়া যায়নি!</h2>
                <Link href={`/academy/${subject}?type=mcq&paper=${paperParam}`} className="primary mt-6 inline-flex items-center gap-2">
                    <ArrowLeft size={16} /> অধ্যায় তালিকায় ফিরুন
                </Link>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-4xl">
            <header className="mb-6 flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <p className="text-xs font-medium text-zinc-500">{subjectCode} · MCQ টিজার</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                        <span className="bangla-digits rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-sm font-semibold text-sky-400">
                            অধ্যায় {formatBanglaNumber(chapter)}
                        </span>
                        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{chapterTitle}</h1>
                    </div>
                </div>
                <Link 
                    href={`/academy/${subject}?type=mcq&paper=${paperParam}`} 
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-zinc-300 hover:bg-white/10"
                >
                    <ArrowLeft size={14} /> ফিরে যান
                </Link>
            </header>

            <div className="mb-6 rounded-xl border border-sky-400/20 bg-sky-400/[.05] p-4">
                <div className="flex items-center justify-between text-sm">
                    <span className="text-sky-200">উত্তর দেওয়া হয়েছে: <strong className="bangla-digits text-white">{formatBanglaNumber(answeredCount)}</strong> / {formatBanglaNumber(questions.length)}</span>
                    <span className="text-emerald-300">সঠিক: <strong className="bangla-digits text-white">{formatBanglaNumber(correctCount)}</strong></span>
                </div>
            </div>

            <div className="space-y-6">
                {questions.map((question, index) => {
                    const qFeedback = feedback[question._id];
                    return (
                        <article key={question._id} className="rounded-2xl border border-white/10 bg-[#14161b] p-5 shadow-xl sm:p-6">
                            <div className="mb-4 flex items-center justify-between gap-3">
                                <span className="bangla-digits grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-sky-500/30 bg-sky-500/15 text-xs font-bold text-sky-400">
                                    {formatBanglaNumber(index + 1)}
                                </span>
                                {qFeedback && (
                                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${qFeedback.correct ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                                        {qFeedback.correct ? <Check size={12} /> : <X size={12} />}
                                        {qFeedback.correct ? 'সঠিক' : 'ভুল'}
                                    </span>
                                )}
                            </div>

                            <div className="mb-5">
                                <McqPrompt question={question} />
                            </div>

                            <div className="grid grid-cols-1 gap-3">
                                {ANSWERS.map((key, optIndex) => {
                                    if (question.options?.[optIndex] === undefined) return null;
                                    
                                    const isCorrectAnswer = qFeedback && key === qFeedback.correctAnswer;
                                    const isWrongSelection = qFeedback && key === qFeedback.selected && !qFeedback.correct;
                                    const isSelected = qFeedback && key === qFeedback.selected;

                                    let className = "border-white/10 bg-[#191c23] text-zinc-200 hover:border-white/25 hover:bg-[#1f232c]";
                                    let status = "selected";
                                    if (isCorrectAnswer) {
                                        className = "border-emerald-500/50 bg-emerald-500/10 text-emerald-100";
                                        status = "correct";
                                    } else if (isWrongSelection) {
                                        className = "border-rose-500/50 bg-rose-500/10 text-rose-100";
                                        status = "incorrect";
                                    }

                                    return (
                                        <button
                                            key={key}
                                            disabled={!!qFeedback}
                                            onClick={() => handleAnswer(question._id, key, question.answer)}
                                            className={`flex min-h-[56px] items-center gap-4 rounded-xl border p-4 text-left transition-all active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-90 ${className}`}
                                        >
                                            <McqOptionBody 
                                                value={question.options[optIndex]} 
                                                label={key} 
                                                selected={isSelected || isCorrectAnswer || isWrongSelection} 
                                                large 
                                                status={status} 
                                            />
                                        </button>
                                    );
                                })}
                            </div>

                            {qFeedback && question.explanation?.trim() && (
                                <details className="group mt-4 rounded-xl border border-sky-500/20 bg-sky-500/[.05] p-4">
                                    <summary className="flex cursor-pointer items-center justify-between text-sm font-semibold text-sky-200">
                                        <span className="flex items-center gap-2"><Lightbulb size={16} /> ব্যাখ্যা দেখুন</span>
                                        <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
                                    </summary>
                                    <div className="mt-3 text-sm leading-relaxed text-sky-100/80">
                                        <McqContent value={question.explanation} />
                                    </div>
                                </details>
                            )}
                        </article>
                    );
                })}
            </div>

            <div className="mt-8 rounded-2xl border border-sky-400/20 bg-gradient-to-br from-sky-500/[.08] to-indigo-500/[.05] p-6 text-center">
                <h3 className="text-lg font-bold text-white">সম্পূর্ণ অনুশীলনের জন্য লগ ইন করুন</h3>
                <p className="mt-2 text-sm text-zinc-300">
                    লগ ইন করুন সব প্রশ্নের অনুশীলন করতে, আপনার অগ্রগতি ট্র্যাক করতে এবং ভুলগুলো পরে আবার দেখতে।
                </p>
                <div className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <Link href="/login" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4468c3] px-6 text-sm font-semibold text-white">
                        <LogIn size={16} /> লগ ইন করুন
                    </Link>
                    <Link href="/register" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-6 text-sm font-semibold text-zinc-200">
                        সাইন আপ করুন
                    </Link>
                </div>
            </div>

            <ScrollToTopButton />
        </div>
    );
}