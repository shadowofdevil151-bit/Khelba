"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";

import SubjectArtwork from "@/features/academy/components/SubjectArtwork";
import { useAuth } from "@/hooks/useAuth";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";

import {
    noteStreams,
    notesSubjectsForStream,
} from "@/lib/notesData"; // ✅ Updated import

export default function NotesHome() {
    const { user } = useAuth();

    const level = user?.profile?.education_level || "HSC";
    const profileStream = (
        user?.profile?.education_stream || "SCIENCE"
    ).toUpperCase();

    // ✅ notesSubjectsForStream now returns subjects with pre-filtered papers
    const subjects = notesSubjectsForStream(profileStream, level);

    const streamName =
        noteStreams.find((stream) => stream.id === profileStream)?.name || "";

    return (
        <>
            <header className="relative isolate mb-4 overflow-hidden rounded-2xl border border-sky-200/10 bg-[#252a35] p-3.5 shadow-[0_18px_55px_rgba(0,0,0,.2)] sm:mb-8 sm:rounded-3xl sm:p-8">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_15%,rgba(56,189,248,.18),transparent_38%),radial-gradient(ellipse_at_10%_100%,rgba(99,102,241,.13),transparent_42%),linear-gradient(120deg,rgba(30,41,59,.65),rgba(37,42,53,.25))]"/>
                <div aria-hidden="true" className="pointer-events-none absolute -right-14 -top-20 -z-10 hidden h-56 w-56 rounded-full border border-sky-200/[.06] sm:block"/>
                <div className="flex flex-row items-center justify-between gap-3 sm:gap-8">
                    <div className="min-w-0">
                        <div className="mb-1 flex items-center gap-1 text-[9px] font-semibold tracking-wide text-sky-200/75 sm:hidden">
                            <Sparkles size={11}/>
                            দ্রুত রিভিশন
                        </div>
                        <div className="eyebrow hidden items-center gap-2 text-xs sm:flex">
                            <Sparkles size={13} className="text-sky-200"/>
                            তোমার পড়ার সঙ্গী · {level}{streamName ? ` · ${streamName}` : ""}
                        </div>
                        <h1 className="text-lg font-bold leading-tight tracking-tight text-white sm:mt-3 sm:text-4xl">
                            নোটস
                        </h1>
                        <p className="mt-1.5 hidden max-w-xl text-sm leading-relaxed text-white/65 sm:block">
                            অধ্যায়ভিত্তিক নোট পড়ো, অল্প সময়ে গুরুত্বপূর্ণ বিষয়গুলো ঝালিয়ে নাও।
                        </p>
                        <p className="mt-1 text-[10px] leading-tight text-white/55 sm:hidden">
                            পাঁচ মিনিটে পড়া ঝালিয়ে নাও
                        </p>
                    </div>

                    <div className="hidden w-fit shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 sm:flex">
                        <span className="grid h-10 w-10 place-items-center rounded-xl border border-sky-200/15 bg-sky-300/10 text-sky-100 sm:h-12 sm:w-12">
                            <BookOpen size={21} aria-hidden="true"/>
                        </span>
                        <span>
                            <span className="block text-xs font-medium text-white/55">তোমার সিলেবাস</span>
                            <span className="bangla-digits mt-0.5 block text-base font-bold text-white">
                                {formatBanglaNumber(subjects.length)}টি বিষয়
                            </span>
                        </span>
                    </div>
                    <div className="bangla-digits flex shrink-0 items-center gap-1.5 rounded-xl border border-sky-200/15 bg-sky-300/[.08] px-2.5 py-2 text-xs font-semibold text-sky-50 sm:hidden">
                        <BookOpen size={14} aria-hidden="true"/>
                        <span>{formatBanglaNumber(subjects.length)}টি বিষয়</span>
                    </div>
                </div>
            </header>

            {/* Subjects Section */}
            {subjects.length > 0 ? (
                <section>
                    <div className="mb-3 sm:mb-4">
                        <div>
                            <div className="eyebrow text-[10px] sm:text-xs">
                                তোমার পাঠ্যক্রম · {level} Notes
                            </div>

                            <h2 className="mt-1 text-lg font-semibold text-white sm:text-2xl">
                                {level === "HSC"
                                    ? `${streamName} বিভাগের বিষয়সমূহ`
                                    : "এসএসসি বিষয়সমূহ"}
                            </h2>
                        </div>
                    </div>

                    <p
                        className="sr-only"
                        role="status"
                        aria-live="polite"
                    >
                        {formatBanglaNumber(subjects.length)}টি বিষয় পাওয়া গেছে
                    </p>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                        {subjects.map((subject) => {
                            // ✅ Calculate total chapters directly from the pre-filtered papers
                            const totalChapters = subject.papers.reduce(
                                (count, paper) => count + paper.chapters.length,
                                0
                            );

                            // ✅ Dynamically use the first available paper for this subject
                            const firstPaper = subject.papers[0].paper;
                            const subjectHref =
                                level === "HSC"
                                    ? `/notes/${subject.shortCode}?stream=${profileStream.toLowerCase()}&paper=${firstPaper}`
                                    : `/notes/${subject.shortCode}?paper=${firstPaper}`;

                            return (
                                <Link
                                    key={subject.shortCode}
                                    href={subjectHref}
                                    className="notes-subject-card panel group relative isolate min-h-[108px] overflow-hidden p-0 transition-[transform,border-color,box-shadow] duration-300 active:scale-[0.99] hover:-translate-y-1 hover:border-white/25 hover:shadow-[0_14px_38px_rgba(0,0,0,.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#18181c] sm:min-h-56"
                                >
                                    {/* Subject Background */}
                                    <div
                                        className={`notes-subject-backdrop notes-subject-backdrop-${subject.shortCode} absolute inset-0 z-0`}
                                    />

                                    {/* Dark Scrim */}
                                    <div
                                        className="pointer-events-none absolute inset-0 z-0 bg-black/35"
                                        aria-hidden="true"
                                    />

                                    {/* Subject Artwork */}
                                    <SubjectArtwork code={subject.shortCode} />

                                    {/* Subject Content */}
                                    <div className="relative z-10 flex min-h-[108px] flex-col justify-between p-4 sm:min-h-56 sm:p-6">
                                        <div className="flex items-start justify-between gap-3">
                                            <span className="rounded-full border border-white/20 bg-black/40 px-2.5 py-0.5 text-[10px] font-semibold text-white/90 sm:px-3 sm:py-1 sm:text-xs sm:font-medium">
                                                {level} · নোটস
                                            </span>

                                            <span
                                                className="grid h-7 w-7 place-items-center rounded-lg border border-white/15 bg-black/25 text-white/90 transition group-hover:scale-105 group-hover:text-white sm:h-10 sm:w-10 sm:rounded-xl"
                                                aria-hidden="true"
                                            >
                                                <BookOpen
                                                    size={14}
                                                    className="sm:hidden"
                                                />

                                                <BookOpen
                                                    size={19}
                                                    className="hidden sm:block"
                                                />
                                            </span>
                                        </div>

                                        <div className="mt-3 sm:mt-0 sm:pr-10">
                                            <h3 className="text-[17px] font-bold leading-snug text-white drop-shadow-[0_2px_12px_rgba(0,0,0,.6)] sm:text-xl sm:font-semibold lg:text-2xl">
                                                {subject.name}
                                            </h3>

                                            <div className="mt-0.5 flex items-center justify-between gap-3 text-xs text-white/70 sm:mt-3 sm:text-sm sm:text-white/80">
                                                <span className="bangla-digits">
                                                    {formatBanglaNumber(
                                                        totalChapters
                                                    )}
                                                    টি অধ্যায়
                                                </span>

                                                <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-bold text-white transition group-hover:gap-1.5 sm:gap-1.5 sm:text-sm sm:font-medium sm:group-hover:gap-2.5">
                                                    নোট পড়ো

                                                    <ArrowRight
                                                        size={13}
                                                        className="sm:hidden"
                                                    />

                                                    <ArrowRight
                                                        size={15}
                                                        className="hidden sm:block"
                                                    />
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </section>
            ) : (
                /* Empty State */
                <section className="notes-empty panel p-6 text-center sm:p-8">
                    <BookOpen
                        className="mx-auto text-white/40"
                        size={30}
                        aria-hidden="true"
                    />

                    <h2 className="mt-3 text-lg font-semibold text-white sm:text-xl">
                        এই বিভাগে নোট পাওয়া যায়নি
                    </h2>

                    <p className="mt-2 text-sm text-white/60">
                        এই বিভাগের নোট যোগ হলে এখানে দেখা যাবে।
                    </p>
                </section>
            )}
        </>
    );
}