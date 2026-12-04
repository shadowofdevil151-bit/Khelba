import Link from "next/link";
import {
    ArrowRight, BarChart3, BookOpen, BookText, Check, ChevronRight,
    GraduationCap, NotebookPen, Swords, UsersRound
} from "lucide-react";

const features = [
    {
        Icon: BookOpen,
        accent: "border-cyan-200/15 bg-cyan-300/[.07] text-cyan-100",
        title: "একাডেমি",
        description: "বিষয় ও অধ্যায়ভিত্তিক পড়াশোনা এবং MCQ ও CQ অনুশীলনের মাধ্যমে প্রস্তুতিকে এগিয়ে নিন।"
    },
    {
        Icon: Swords,
        accent: "border-rose-200/15 bg-rose-300/[.07] text-rose-100",
        title: "ব্যাটল",
        description: "বন্ধুদের সঙ্গে প্রশ্নভিত্তিক প্রতিযোগিতায় অংশ নিয়ে নিজের দক্ষতা যাচাই করুন।"
    },
    {
        Icon: NotebookPen,
        accent: "border-amber-200/15 bg-amber-300/[.07] text-amber-100",
        title: "নোটস",
        description: "অধ্যায়ভিত্তিক শিক্ষামূলক নোট ব্যবহার করে পড়াশোনাকে আরও গোছানো করুন।"
    },
    {
        Icon: BarChart3,
        accent: "border-emerald-200/15 bg-emerald-300/[.07] text-emerald-100",
        title: "নিজের অগ্রগতি",
        description: "অনুশীলনের ফল ও ব্যাটলের অগ্রগতি নিজের প্রোফাইলে পর্যবেক্ষণ করুন।"
    },
    {
        Icon: UsersRound,
        accent: "border-violet-200/15 bg-violet-300/[.07] text-violet-100",
        title: "বন্ধুদের সঙ্গে",
        description: "বন্ধুদের সঙ্গে যুক্ত থাকুন, বার্তা পাঠান এবং একসঙ্গে শেখার অভিজ্ঞতা ভাগ করুন।"
    }
];

function SectionHeading({ eyebrow, title, description, centered = false }) {
    return <div className={`mb-8 max-w-2xl ${centered ? "mx-auto text-center" : ""}`}>
        <p className="mb-2 text-xs font-semibold tracking-wide text-indigo-200/80">{eyebrow}</p>
        <h2 className="text-2xl font-semibold leading-snug tracking-tight text-white sm:text-3xl">{title}</h2>
        <p className={`mt-3 text-sm leading-7 text-paper/55 sm:text-base ${centered ? "mx-auto max-w-xl" : ""}`}>{description}</p>
    </div>;
}

export function FeaturesSection() {
    return <section id="features" className="scroll-mt-24 border-b border-white/[.06]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
            <SectionHeading eyebrow="এক প্ল্যাটফর্মে" title="পড়াশোনার জন্য দরকারি সবকিছু" description="শেখা, অনুশীলন ও অগ্রগতি—একটি পরিচিত জায়গা থেকেই এগিয়ে নিন।"/>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {features.map(({ Icon, accent, title, description }) => <article key={title} className="group rounded-2xl border border-white/[.09] bg-[#252525] p-5 transition-colors hover:border-white/20 hover:bg-[#28292c] motion-reduce:transition-none">
                    <span className={`grid h-10 w-10 place-items-center rounded-xl border transition-colors group-hover:bg-white/[.1] motion-reduce:transition-none ${accent}`}><Icon size={19}/></span>
                    <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-paper/55">{description}</p>
                </article>)}
            </div>
        </div>
    </section>;
}

function LevelCard({ level, label, description, subjects, accent }) {
    return <article className="rounded-2xl border border-white/[.09] bg-[#252525] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border ${accent}`}><GraduationCap size={21}/></span>
                <div>
                    <p className="text-[11px] font-medium uppercase tracking-[.13em] text-indigo-200/70">{level}</p>
                    <h3 className="mt-1 text-lg font-semibold text-white">{label}</h3>
                </div>
            </div>
            <span className="shrink-0 rounded-full border border-white/[.09] px-2.5 py-1 text-[10px] text-paper/55">{new Intl.NumberFormat("bn-BD").format(subjects.length)} বিষয়</span>
        </div>
        <p className="mt-4 text-sm leading-6 text-paper/55">{description}</p>
        <ul aria-label={`${level} এর বিষয়সমূহ`} className="mt-4 flex flex-wrap gap-2">
            {subjects.map((subject) => <li key={`${level}-${subject.shortCode}`} className="rounded-lg border border-white/[.08] bg-black/[.12] px-2.5 py-1.5 text-xs text-paper/75">{subject.name}</li>)}
        </ul>
        <Link href="/register" className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-medium text-indigo-200 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-indigo-300 motion-reduce:transition-none">
            শেখা শুরু করুন <ArrowRight size={15}/>
        </Link>
    </article>;
}

export function SubjectExplorerSection({ sscSubjects, hscSubjects }) {
    return <section id="subjects" className="scroll-mt-24 border-b border-white/[.06]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
            <SectionHeading eyebrow="বিষয় বেছে নিন" title="আপনার পড়াশোনা শুরু হোক এখান থেকে" description="নিজের স্তর অনুযায়ী বিষয়গুলো ঘুরে দেখুন। বিষয় ও অধ্যায়ের তালিকা অ্যাকাউন্ট ছাড়াই দেখা যাবে।"/>
            <div className="grid gap-4 lg:grid-cols-2">
                <LevelCard level="SSC" label="মাধ্যমিক পর্যায়" description="নবম ও দশম শ্রেণির বিষয়সমূহ" subjects={sscSubjects} accent="border-sky-200/20 bg-sky-300/[.08] text-sky-100"/>
                <LevelCard level="HSC" label="উচ্চমাধ্যমিক পর্যায়" description="একাদশ ও দ্বাদশ শ্রেণির বিষয়সমূহ" subjects={hscSubjects} accent="border-violet-200/20 bg-violet-300/[.08] text-violet-100"/>
            </div>
        </div>
    </section>;
}

const steps = [
    { number: "০১", tone: "text-sky-200", title: "নিজের স্তর বেছে নিন", description: "SSC বা HSC এবং আপনার পড়াশোনার বিষয়গুলো খুঁজে নিন।" },
    { number: "০২", tone: "text-emerald-200", title: "পড়ুন ও অনুশীলন করুন", description: "অধ্যায়ভিত্তিক কনটেন্ট, MCQ, CQ ও নোটস দিয়ে প্রস্তুতি নিন।" },
    { number: "০৩", tone: "text-amber-200", title: "এগিয়ে যান একসঙ্গে", description: "নিজের অগ্রগতি দেখুন এবং চাইলে বন্ধুদের সঙ্গে ব্যাটলে অংশ নিন।" }
];

export function HowItWorksSection() {
    return <section id="about" className="scroll-mt-24 border-b border-white/[.06]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
            <SectionHeading eyebrow="Khelba সম্পর্কে" title="শুরু করুন সহজভাবেই" description="পড়াশোনাকে ছোট, পরিষ্কার ধাপে এগিয়ে নিন—নিজের লক্ষ্য ও গতির সঙ্গে মিলিয়ে।"/>
            <ol className="grid gap-3 md:grid-cols-3">
                {steps.map((step) => <li key={step.number} className="relative rounded-2xl border border-white/[.09] bg-[#252525] p-5 sm:p-6">
                    <span className={`text-xs font-semibold tracking-[.12em] ${step.tone}`}>{step.number}</span>
                    <h3 className="mt-3 text-base font-semibold text-white">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-paper/55">{step.description}</p>
                    <span aria-hidden="true" className="absolute right-5 top-5 text-white/15"><ChevronRight size={18}/></span>
                </li>)}
            </ol>
        </div>
    </section>;
}

export function ProductPreviewSection({ subject, chapter }) {
    return <section className="border-b border-white/[.06]">
        <div className="mx-auto grid max-w-7xl items-center gap-9 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[.8fr_1.2fr] lg:gap-16 lg:px-10">
            <div>
                <SectionHeading eyebrow="পণ্যের অভিজ্ঞতা" title="এক নজরে আপনার শেখার জায়গা" description="বিষয় ও অধ্যায়ে গুছানো পড়াশোনা, অনুশীলনের সুযোগ এবং বন্ধুদের সঙ্গে শেখার অভিজ্ঞতা—সবই Khelba-তে।"/>
                <ul className="space-y-3">
                    {[
                        "বিষয় ও অধ্যায় অনুযায়ী কনটেন্ট",
                        "MCQ ও সৃজনশীল প্রশ্নের অনুশীলন",
                        "বন্ধুত্বপূর্ণ ব্যাটল এবং অগ্রগতি"
                    ].map((item) => <li key={item} className="flex items-center gap-2.5 text-sm text-paper/70"><Check size={16} className="shrink-0 text-emerald-300"/>{item}</li>)}
                </ul>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1.1fr_.9fr]">
                <article className="rounded-2xl border border-white/[.1] bg-[#252525] p-4 sm:p-5">
                    <div className="flex items-center justify-between border-b border-white/[.08] pb-3">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-white"><BookOpen size={15} className="text-cyan-200"/> একাডেমি</span>
                        <span className="text-[10px] text-paper/45">SSC · বিজ্ঞান</span>
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-white">{subject?.name || "বিষয় নির্বাচন"}</h3>
                    <p className="mt-1 text-xs text-paper/50">অধ্যায়ভিত্তিক পড়াশোনা</p>
                    <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/[.08] bg-black/[.12] p-3">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[.06] text-[11px] text-paper/70">০১</span>
                        <span className="min-w-0 flex-1 truncate text-xs text-paper/80">{chapter?.title || "অধ্যায়"}</span>
                        <ChevronRight size={15} className="shrink-0 text-paper/35"/>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <span className="rounded-lg border border-white/[.08] px-2.5 py-1.5 text-[10px] text-paper/60">MCQ অনুশীলন</span>
                        <span className="rounded-lg border border-white/[.08] px-2.5 py-1.5 text-[10px] text-paper/60">CQ অনুশীলন</span>
                    </div>
                </article>
                <div className="grid gap-3">
                    <article className="rounded-2xl border border-white/[.1] bg-[#252525] p-4">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-white"><Swords size={15} className="text-rose-200"/> ব্যাটল</span>
                        <p className="mt-2 text-xs leading-5 text-paper/55">বন্ধুর সঙ্গে প্রশ্নভিত্তিক প্রতিযোগিতা</p>
                    </article>
                    <article className="rounded-2xl border border-white/[.1] bg-[#252525] p-4">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-white"><BookText size={15} className="text-amber-200"/> নোটস</span>
                        <p className="mt-2 text-xs leading-5 text-paper/55">অধ্যায়ভিত্তিক নোট এক জায়গায়</p>
                    </article>
                </div>
            </div>
        </div>
    </section>;
}

export function FinalCTASection() {
    return <section className="border-b border-white/[.06]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
            <div className="flex flex-col items-start justify-between gap-7 rounded-2xl border border-indigo-200/15 bg-[linear-gradient(115deg,rgba(68,104,195,.13),rgba(37,37,37,.9)_56%)] p-6 sm:flex-row sm:items-center sm:p-9">
                <div className="max-w-2xl">
                    <p className="text-xs font-semibold text-indigo-200/80">আজ থেকেই শুরু হোক</p>
                    <h2 className="mt-2 text-2xl font-semibold leading-snug text-white sm:text-3xl">আপনার শেখার যাত্রা শুরু হোক আজই।</h2>
                    <p className="mt-3 text-sm leading-6 text-paper/60">একটি অ্যাকাউন্ট তৈরি করে Khelba-এর শিক্ষামূলক অভিজ্ঞতার সঙ্গে যুক্ত হোন।</p>
                </div>
                <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:min-w-[180px]">
                    <Link href="/register" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4468c3] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#5579d1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-200 motion-reduce:transition-none">অ্যাকাউন্ট তৈরি করুন <ArrowRight size={15}/></Link>
                    <Link href="/login" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/10 px-4 text-sm font-medium text-paper/80 transition-colors hover:bg-white/[.04] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 motion-reduce:transition-none">লগ ইন করুন</Link>
                </div>
            </div>
        </div>
    </section>;
}
