import Link from "next/link";
import { ArrowDown, ArrowRight, BookOpen, Check, ChevronRight, Swords } from "lucide-react";
import AcademyCompanionCard from "@/features/public-home/components/AcademyCompanionCard";

export default function HomeHero({ subject, chapter, companionChoices }) {
    const subjectName = subject?.name || "পদার্থবিজ্ঞান";
    const chapterName = chapter?.title || "অধ্যায়ভিত্তিক অনুশীলন";

    return <section id="home" className="relative overflow-hidden border-b border-white/[.06]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_76%_34%,rgba(68,104,195,.16),transparent_44%),radial-gradient(ellipse_at_8%_80%,rgba(16,185,129,.07),transparent_38%)]"/>
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:px-10 lg:py-24">
            <div className="max-w-2xl">
                <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-300/15 bg-indigo-300/[.06] px-3 py-1.5 text-xs font-medium text-indigo-100/85">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-indigo-300"/>
                    SSC ও HSC শিক্ষার্থীদের জন্য
                </p>
                <h1 className="max-w-full text-[1.875rem] font-bold leading-[1.32] tracking-tight text-white sm:max-w-[20ch] sm:text-[2.25rem] sm:leading-[1.28] md:max-w-[13ch] md:text-5xl md:leading-[1.23] lg:text-[3.55rem]">
                    <span className="md:hidden">শিখো, অনুশীলন করো।<br/><span className="text-indigo-200">এগিয়ে যাও।</span></span>
                    <span className="hidden md:inline">পড়াশোনা, অনুশীলন আর প্রতিযোগিতা <span className="text-indigo-200">— এক জায়গায়।</span></span>
                </h1>
                <p className="mt-5 max-w-xl text-base leading-8 text-paper/65 sm:text-lg sm:leading-9">
                    বিষয়ভিত্তিক পড়া, অনুশীলন ও বন্ধুদের সঙ্গে ব্যাটল—সব এক জায়গায়।
                </p>
                <div className="mt-8 flex flex-col gap-3 min-[420px]:flex-row">
                    <Link href="/register" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#4468c3] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(68,104,195,.2)] transition-colors hover:bg-[#5579d1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-indigo-200 motion-reduce:transition-none">
                        শেখা শুরু করুন <ArrowRight size={17}/>
                    </Link>
                    <Link href="#subjects" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/10 px-5 text-sm font-semibold text-paper/85 transition-colors hover:border-white/20 hover:bg-white/[.04] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-indigo-300 motion-reduce:transition-none">
                        বিষয়সমূহ দেখুন <ArrowDown size={16}/>
                    </Link>
                </div>
                <p className="mt-5 text-xs leading-6 text-paper/40">বিষয় ও অধ্যায়ের তালিকা দেখতে অ্যাকাউন্টের প্রয়োজন নেই।</p>
            </div>

            <div aria-label={`${subjectName} বিষয়ের একাডেমি প্রিভিউ`} className="relative mx-auto w-full max-w-[500px]">
                <div aria-hidden="true" className="pointer-events-none absolute -inset-5 z-0 rounded-[2rem] bg-indigo-400/[.06] blur-2xl"/>
                <AcademyCompanionCard choices={companionChoices}/>
                <div className="relative z-10 mt-3 overflow-hidden rounded-2xl border border-white/[.12] bg-[#242629] shadow-[0_28px_80px_rgba(0,0,0,.32)]">
                    <div className="flex items-center justify-between border-b border-white/[.08] px-4 py-3.5 sm:px-5">
                        <div className="flex items-center gap-2.5">
                            <span className="grid h-8 w-8 place-items-center rounded-lg border border-cyan-200/20 bg-gradient-to-br from-cyan-300/[.16] to-indigo-300/[.08] text-cyan-100"><BookOpen size={16}/></span>
                            <div>
                                <p className="text-xs font-semibold text-white">একাডেমি</p>
                                <p className="mt-0.5 text-[10px] text-paper/45">বিষয় থেকে অধ্যায়ে</p>
                            </div>
                        </div>
                        <span className="rounded-full border border-white/[.09] px-2.5 py-1 text-[10px] font-medium text-paper/55">SSC · বিজ্ঞান</span>
                    </div>
                    <div className="p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-[11px] text-paper/45">আপনার বিষয়</p>
                                <h2 className="mt-1 text-xl font-semibold text-white sm:text-2xl">{subjectName}</h2>
                            </div>
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet-200/20 bg-violet-300/[.08] text-violet-100"><BookOpen size={19}/></span>
                        </div>
                        <div className="mt-5">
                            <p className="mb-2.5 text-[11px] font-medium text-paper/50">অধ্যায়</p>
                            <div className="rounded-xl border border-white/[.08] bg-black/[.12] p-3.5">
                                <div className="flex items-center gap-3">
                                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[.06] text-xs font-semibold text-paper/75">০১</span>
                                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-paper/90">{chapterName}</span>
                                    <ChevronRight size={16} className="shrink-0 text-paper/35"/>
                                </div>
                            </div>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2.5">
                            <div className="flex items-center gap-2 rounded-xl border border-white/[.08] bg-white/[.025] px-3 py-3 text-xs text-paper/75"><Check size={14} className="text-emerald-300"/> MCQ অনুশীলন</div>
                            <div className="flex items-center gap-2 rounded-xl border border-white/[.08] bg-white/[.025] px-3 py-3 text-xs text-paper/75"><Check size={14} className="text-emerald-300"/> CQ অনুশীলন</div>
                        </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-white/[.08] px-4 py-3 sm:px-5">
                        <span className="text-[11px] text-paper/45">নিজের গতিতে শিখুন</span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-200"><Swords size={13}/> বন্ধুত্বপূর্ণ ব্যাটল</span>
                    </div>
                </div>
            </div>
        </div>
    </section>;
}
