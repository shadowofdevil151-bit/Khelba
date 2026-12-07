"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, BookOpen, Brain, RotateCw, Target } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { findNotesChapter, findNotesSubject, noteStreams } from "@/lib/notesData";
import LoadingState from "@/components/LoadingState";
import { cache, cacheKeys } from "@/lib/cache";

const NotesMarkdown = dynamic(() => import("@/features/notes/components/NotesMarkdown"), {
    ssr: false,
    loading: () => <div className="min-h-64 flex items-center justify-center"><span className="animate-pulse text-zinc-500">রেন্ডার হচ্ছে…</span></div>
});

const CHAPTER_PREFIX = /^\s*(?:অধ্যায়|অধ্যায়|Chapter)\s*[০-৯0-9]+\s*[::：.\-–—)]\s*/i;

function formatChapterTitle(title) {
    if (!title) return "";
    return title.replace(CHAPTER_PREFIX, "").trim() || title;
}

const mobileReaderStyles = `
@media (max-width: 639px) {
  .notes-reader.panel {
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    padding: 0.75rem 1rem 7rem;
  }
  .notes-reader .notes-markdown p,
  .notes-reader .notes-markdown li {
    font-size: 15.5px;
    line-height: 1.78;
    color: rgba(231,237,247,0.9);
    margin-bottom: 0.875rem;
  }
  .notes-reader .notes-markdown li { margin-bottom: 0.5rem; }
  .notes-reader .notes-markdown h1 {
    font-size: 22px; line-height: 1.3; font-weight: 700; color: #fff;
    margin: 1.5rem 0 0.75rem;
  }
  .notes-reader .notes-markdown h2 {
    font-size: 18px; line-height: 1.4; font-weight: 700; color: #fff;
    margin: 1.75rem 0 0.75rem; padding-bottom: 0.5rem;
    border-bottom: 1px solid rgba(255,255,255,0.08);
  }
  .notes-reader .notes-markdown h3 {
    font-size: 15.5px; font-weight: 700; color: #bae6fd;
    margin: 1.25rem 0 0.5rem;
  }
  .notes-reader .notes-markdown blockquote {
    border-radius: 0.75rem; border-left: 4px solid #38bdf8;
    background: rgba(255,255,255,0.04);
    padding: 0.75rem 0.875rem; margin: 1rem 0;
    font-size: 14.5px; line-height: 1.7;
  }
  .notes-reader .notes-markdown strong { color: #fff; font-weight: 700; }
  .notes-reader .notes-markdown code {
    background: rgba(255,255,255,0.07); padding: 0.1em 0.35em;
    border-radius: 4px; font-size: 0.9em;
  }
  .notes-reader .notes-markdown pre {
    overflow-x: auto; border-radius: 0.75rem;
    background: #18181c; border: 1px solid rgba(255,255,255,0.1);
    padding: 0.75rem 1rem; margin: 1rem 0;
    font-size: 13px; line-height: 1.5;
    -webkit-overflow-scrolling: touch;
  }
  .notes-reader .notes-markdown figure {
    margin: 1rem 0; display: flex; flex-direction: column; align-items: center;
  }
  .notes-reader .notes-markdown figcaption {
    margin-top: 0.375rem; text-align: center;
    font-size: 11.5px; color: rgba(231,237,247,0.55);
  }
  .notes-reader .notes-markdown .katex-display {
    margin: 1rem 0; overflow-x: auto; overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
    border-radius: 0.75rem; border: 1px solid rgba(255,255,255,0.1);
    background: #18181c; padding: 0.75rem 1rem; text-align: center;
  }
  .notes-reader .notes-markdown .katex { font-size: 0.95em; }
  .notes-reader .notes-markdown table { font-size: 13px; }
  .notes-reader .notes-markdown th {
    background: rgba(255,255,255,0.06);
    padding: 0.5rem 0.75rem;
    text-align: left; font-weight: 700; color: #fff;
    white-space: nowrap;
  }
  .notes-reader .notes-markdown td {
    border-top: 1px solid rgba(255,255,255,0.06);
    padding: 0.5rem 0.75rem;
    color: rgba(231,237,247,0.85);
    line-height: 1.4;
  }
  .notes-reader .notes-markdown .notes-table-wrap {
    margin: 1rem 0; width: 100%; overflow-x: auto;
    border-radius: 0.75rem; border: 1px solid rgba(255,255,255,0.1);
    background: #1a1a1f;
    -webkit-overflow-scrolling: touch;
  }
  .notes-reader .notes-markdown .katex-display::-webkit-scrollbar,
  .notes-reader .notes-markdown .notes-table-wrap::-webkit-scrollbar {
    height: 6px;
  }
  .notes-reader .notes-markdown .katex-display::-webkit-scrollbar-thumb,
  .notes-reader .notes-markdown .notes-table-wrap::-webkit-scrollbar-thumb {
    background: rgba(255,255,255,0.15); border-radius: 3px;
  }
}
`;

export default function NotesChapterPage({ subjectCode, chapterSlug, paperNumber }) {
    const { user } = useAuth();
    const level = user?.profile?.education_level || "HSC";
    const profileStream = user?.profile?.education_stream || "SCIENCE";

    const subject = useMemo(
        () => findNotesSubject(subjectCode, level, profileStream),
        [subjectCode, level, profileStream]
    );

    const chapter = useMemo(
        () => findNotesChapter(subject, chapterSlug, paperNumber, level),
        [subject, chapterSlug, paperNumber, level]
    );

    const [content, setContent] = useState("");
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [retryKey, setRetryKey] = useState(0);
    const [stream, setStream] = useState(profileStream);
    const [resolvedChapterKey, setResolvedChapterKey] = useState(null);

    const chapterKey = `${level}:${subjectCode}:${paperNumber || ""}:${chapterSlug}`;
    const chapterLoading = loading || resolvedChapterKey !== chapterKey;

    useEffect(() => {
        const queryStream = new URLSearchParams(window.location.search).get("stream")?.toUpperCase();
        const availableStreams = subject?.papers.flatMap(p => p.streams || []) || [];
        const selected = availableStreams.find(item => item === queryStream || item === profileStream);
        setStream(selected || profileStream);
    }, [subject, profileStream]);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [subjectCode, chapterSlug, paperNumber]);

    useEffect(() => {
        if (!chapter || !["SSC", "HSC"].includes(level)) {
            setLoading(false);
            return undefined;
        }

        const controller = new AbortController();
        const cacheKey = cacheKeys.noteChapter(chapter.fileCandidates[0]);

        // ✅ SYNCHRONOUS CACHE CHECK: If we have fresh data, render instantly
        const cachedMeta = cache.getWithMeta(cacheKey);
        if (cachedMeta && cachedMeta.data) {
            setContent(cachedMeta.data);
            setResolvedChapterKey(chapterKey);
            setFailed(false);

            // If data is stale (notes rarely change, but still check), trigger background revalidation
            if (cachedMeta.isStale) {
                loadNoteInBackground(controller.signal, cacheKey);
            }

            setLoading(false);
            return () => controller.abort();
        }

        // No cache or expired - show loading and fetch
        setLoading(true);
        setFailed(false);
        setContent("");

        loadNote(controller.signal, cacheKey)
            .catch((error) => {
                if (error.name !== "AbortError") {
                    setFailed(true);
                    setResolvedChapterKey(chapterKey);
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [chapter, chapterKey, level, retryKey]);

    const loadNote = async (signal, cacheKey) => {
        // Try each file candidate
        for (const file of chapter.fileCandidates) {
            const fileUrl = `/${file.split("/").map(encodeURIComponent).join("/")}`;
            try {
                const response = await fetch(fileUrl, { signal });
                if (response.ok) {
                    const text = await response.text();
                    // ✅ Store in cache
                    cache.set(cacheKey, text);
                    setContent(text);
                    setResolvedChapterKey(chapterKey);
                    return;
                }
                if (response.status !== 404) {
                    throw new Error("Note file could not be loaded.");
                }
            } catch (error) {
                if (error.name === "AbortError") throw error;
                // Continue to next candidate
            }
        }
        throw new Error("Note file was not found.");
    };

    const loadNoteInBackground = async (signal, cacheKey) => {
        try {
            for (const file of chapter.fileCandidates) {
                const fileUrl = `/${file.split("/").map(encodeURIComponent).join("/")}`;
                const response = await fetch(fileUrl, { signal });
                if (response.ok) {
                    const text = await response.text();
                    cache.set(cacheKey, text);
                    setContent(text);
                    return;
                }
            }
        } catch {
            // Silently fail background revalidation
        }
    };

    if (!["SSC", "HSC"].includes(level)) return <EmptyState title="এই স্তরের নোট এখনো প্রস্তুত নয়" detail="শুধু SSC ও HSC নোটস পাওয়া যায়।" />;
    if (!subject || !chapter) return <EmptyState title="অধ্যায়টি পাওয়া যায়নি" detail="এই অধ্যায়ের নোট ক্যাটালগে নেই বা লিংকটি ঠিক নয়।" />;

    const streamName = noteStreams.find(item => item.id === stream)?.name;
    const currentPaper = subject.papers.find(p => p.paper === chapter.paper) || subject.papers[0];
    const chapterIndex = currentPaper.chapters.findIndex(item => String(item.number) === String(chapter.number)) ?? -1;
    const previous = currentPaper.chapters[chapterIndex - 1];
    const next = currentPaper.chapters[chapterIndex + 1];
    const displayTitle = formatChapterTitle(chapter.title);
    const markdownBody = content.replace(/^#{1,2}\s+[^\r\n]*(?:\r?\n)+/, "");

    const practiceQuery = `type=mcq&paper=${currentPaper.paper}${level === "HSC" ? `&stream=${stream.toLowerCase()}` : ""}`;
    const cqPracticeQuery = `type=cq&paper=${currentPaper.paper}${level === "HSC" ? `&stream=${stream.toLowerCase()}` : ""}`;
    const chapterHref = `/notes/${subject.shortCode}?${level === "HSC" ? `stream=${stream.toLowerCase()}&` : ""}paper=${currentPaper.paper}`;

    return (
        <>
            <style>{mobileReaderStyles}</style>
            <div className="sticky top-14 z-20 -mx-4 mb-3 flex items-center gap-2 border-b border-white/[0.08] bg-[#202020]/92 px-4 py-2.5 backdrop-blur-xl sm:hidden">
                <Link href={chapterHref} aria-label="অধ্যায় তালিকায় ফিরুন" className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[.06] text-white/85">
                    <ArrowLeft size={14} />
                </Link>
                <span className="truncate text-xs font-bold text-white">{displayTitle}</span>
            </div>
            <Link href={chapterHref} className="ghost mb-5 hidden items-center gap-2 sm:inline-flex">
                <ArrowLeft size={16} /> অধ্যায় তালিকা
            </Link>
            <header className="panel mb-5 hidden p-5 sm:block sm:p-7">
                <div className="eyebrow">{subject.name}{streamName ? ` · ${streamName}` : ""}</div>
                <h1 className="mt-2 text-2xl font-semibold leading-snug text-white sm:text-3xl">{displayTitle}</h1>
                <p className="mt-2 text-sm text-white/55">{level} Notes · {currentPaper.paper === 1 ? "১ম পত্র" : "২য় পত্র"}</p>
            </header>
            <nav aria-label="Academy-তে অনুশীলন" className="mb-4 grid grid-cols-2 gap-2 sm:mb-5">
                <Link href={`/academy/${subject.shortCode}?${practiceQuery}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-sky-400/25 bg-sky-400/[.08] px-3 py-2 text-sm font-semibold text-sky-100 transition hover:bg-sky-400/[.14]">
                    <Target size={16} /> MCQ অনুশীলন
                </Link>
                <Link href={`/academy/${subject.shortCode}?${cqPracticeQuery}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-violet-400/25 bg-violet-400/[.08] px-3 py-2 text-sm font-semibold text-violet-100 transition hover:bg-violet-400/[.14]">
                    <Brain size={16} /> CQ অনুশীলন
                </Link>
            </nav>
            <article className="notes-reader panel min-w-0 overflow-hidden sm:p-7 lg:p-10">
                {chapterLoading ? (
                    <LoadingState compact title="নোট প্রস্তুত হচ্ছে" detail="অধ্যায়ের পাঠ খুলছি…" className="min-h-64" />
                ) : failed ? (
                    <div role="status" className="notes-empty mx-auto max-w-lg py-12 text-center">
                        <BookOpen className="mx-auto text-white/40" size={30} />
                        <h2 className="mt-4 text-xl font-semibold text-white">নোটটি এখন খোলা যাচ্ছে না</h2>
                        <p className="mt-2 text-sm text-white/60">ফাইলটি সাময়িকভাবে পাওয়া যাচ্ছে না। আবার চেষ্টা করো।</p>
                        <button type="button" onClick={() => setRetryKey(key => key + 1)} className="primary mt-5 inline-flex items-center gap-2">
                            <RotateCw size={15} /> আবার লোড করো
                        </button>
                    </div>
                ) : (
                    <div className="notes-markdown">
                        <NotesMarkdown content={markdownBody} />
                    </div>
                )}
            </article>
            {!chapterLoading && (
                <nav aria-label="অধ্যায় নেভিগেশন" className="mt-4 flex items-stretch justify-between gap-3">
                    {previous ? (
                        <Link href={`/notes/${subject.shortCode}/${previous.number}?paper=${currentPaper.paper}${level === "HSC" ? `&stream=${stream.toLowerCase()}` : ""}`} className="ghost flex min-w-0 items-center gap-2">
                            <ArrowLeft size={16} />
                            <span className="truncate">{formatChapterTitle(previous.title)}</span>
                        </Link>
                    ) : <span />}
                    {next && (
                        <Link href={`/notes/${subject.shortCode}/${next.number}?paper=${currentPaper.paper}${level === "HSC" ? `&stream=${stream.toLowerCase()}` : ""}`} className="ghost flex min-w-0 items-center gap-2 text-right">
                            <span className="truncate">{formatChapterTitle(next.title)}</span>
                            <ArrowRight size={16} />
                        </Link>
                    )}
                </nav>
            )}
        </>
    );
}

function EmptyState({ title, detail }) {
    return (
        <section className="notes-empty panel mx-auto my-8 max-w-2xl p-6 text-center sm:p-12">
            <BookOpen className="mx-auto text-white/40" size={30} />
            <h1 className="mt-4 text-xl font-semibold text-white sm:text-2xl">{title}</h1>
            <p className="mt-2 text-sm leading-7 text-white/60">{detail}</p>
            <Link href="/notes" className="ghost mt-5 inline-flex items-center gap-2">
                <ArrowLeft size={15} /> নোটসে ফিরুন
            </Link>
        </section>
    );
}