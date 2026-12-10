import { sscSubjects } from "@/data/SSC";
import { hscSubjects } from "@/data/HSC";
import Image from "next/image";
import Link from "next/link";
import {
    ArrowRight, BarChart3, BookOpen, BookText, Brain, Check, ChevronRight,
    Flame, GraduationCap, MessageCircle, NotebookPen, Shield, Sparkles,
    Swords, Target, Trophy, UsersRound, Zap
} from "lucide-react";
import PublicNavbar from "@/features/public-home/components/PublicNavbar";
import PublicFooter from "@/features/public-home/components/PublicFooter";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";

export const metadata = {
    title: { absolute: "ফিচারসমূহ — Khelba-র সব সুবিধা এক নজরে" },
    description: "Khelba-র একাডেমি, ব্যাটল ও নোটস ফিচার সম্পর্কে বিস্তারিত জানুন। বিষয়ভিত্তিক পড়াশোনা, MCQ/CQ অনুশীলন, বন্ধুদের সাথে লাইভ ব্যাটল এবং অধ্যায়ভিত্তিক নোটস।",
    alternates: { canonical: "/features" },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
    openGraph: {
        type: "website",
        locale: "bn_BD",
        siteName: "Khelba",
        title: "ফিচারসমূহ — Khelba-র সব সুবিধা",
        description: "একাডেমি, ব্যাটল ও নোটস — একটি প্ল্যাটফর্মে সব।",
        url: "/features",
        images: [{ url: "/logo.webp", width: 780, height: 756, alt: "Khelba" }]
    }
};

const totalSubjects = sscSubjects.length + hscSubjects.length;

/* ────────────────────────────────────────────────────────────── */
/* Feature data                                                    */
/* ────────────────────────────────────────────────────────────── */
const features = [
    {
        id: "academy",
        Icon: BookOpen,
        accent: "border-cyan-200/15 bg-cyan-300/[.07] text-cyan-100",
        glow: "bg-cyan-400/[.10]",
        title: "একাডেমি",
        tagline: "শিখুন, অনুশীলন করুন, দক্ষতা গড়ুন",
        description: "বিষয় ও অধ্যায়ভিত্তিক পড়াশোনা এবং MCQ ও CQ অনুশীলনের মাধ্যমে SSC ও HSC প্রস্তুতিকে এগিয়ে নিন।",
        highlights: [
            { icon: Target, text: "MCQ অনুশীলন — ৫/১০/২০/৫০ প্রশ্নের ব্যাচ" },
            { icon: Brain, text: "CQ অনুশীলন — টপিকভিত্তিক সৃজনশীল প্রশ্ন" },
            { icon: BarChart3, text: "অধ্যায়ভিত্তিক অগ্রগতি ট্র্যাকিং" },
            { icon: Sparkles, text: "ভুল উত্তর পুনরায় অনুশীলন" }
        ],
        preview: {
            title: "একাডেমি ড্যাশবোর্ড",
            items: [
                "বিষয় বেছে নিন (পদার্থ, রসায়ন, গণিত...)",
                "অধ্যায়ের তালিকা থেকে শুরু করুন",
                "MCQ/CQ টগল করে অনুশীলন করুন",
                "ফলাফল ও নির্ভুলতা দেখুন"
            ]
        }
    },
    {
        id: "battle",
        Icon: Swords,
        accent: "border-rose-200/15 bg-rose-300/[.07] text-rose-100",
        glow: "bg-rose-400/[.10]",
        title: "ব্যাটল",
        tagline: "বন্ধুদের সাথে লাইভ প্রতিযোগিতা",
        description: "রিয়েল-টাইম MCQ ব্যাটলে বন্ধু বা যেকোনো প্রতিপক্ষের সাথে লড়াই করুন। দ্রুত উত্তর দিন, পয়েন্ট জিতুন, গ্লোবাল র‍্যাঙ্কিংয়ে এগিয়ে যান।",
        highlights: [
            { icon: Zap, text: "লাইভ রিয়েল-টাইম ম্যাচমেকিং" },
            { icon: Trophy, text: "গ্লোবাল র‍্যাঙ্কিং ও ব্যাটল পয়েন্ট" },
            { icon: UsersRound, text: "বন্ধুকে চ্যালেঞ্জ করুন" },
            { icon: MessageCircle, text: "ম্যাচের মধ্যে চ্যাট" }
        ],
        preview: {
            title: "ব্যাটল অ্যারেনা",
            items: [
                "বিষয় ও অধ্যায় বেছে নিন",
                "প্রতিপক্ষ খুঁজুন বা বন্ধুকে আমন্ত্রণ জানান",
                "১০টি প্রশ্নে লড়াই করুন",
                "ফলাফল ও পয়েন্ট আপডেট দেখুন"
            ]
        }
    },
    {
        id: "notes",
        Icon: NotebookPen,
        accent: "border-amber-200/15 bg-amber-300/[.07] text-amber-100",
        glow: "bg-amber-400/[.10]",
        title: "নোটস",
        tagline: "অধ্যায়ভিত্তিক পড়ার সঙ্গী",
        description: "SSC ও HSC-র প্রতিটি বিষয়ের অধ্যায়ভিত্তিক গুছানো নোটস। দ্রুত রিভিশন, গণিত ও সূত্র সহ পড়াশোনা।",
        highlights: [
            { icon: BookText, text: "বিষয় ও অধ্যায়ভিত্তিক নোট" },
            { icon: GraduationCap, text: "SSC ও HSC উভয় স্তরের জন্য" },
            { icon: Sparkles, text: "গণিত সূত্র ও ছবি সহ" },
            { icon: ChevronRight, text: "পরবর্তী অধ্যায়ে সহজ নেভিগেশন" }
        ],
        preview: {
            title: "নোটস রিডার",
            items: [
                "বিষয় বেছে নিন (পদার্থ, রসায়ন...)",
                "অধ্যায়ের তালিকা থেকে নোট খুলুন",
                "Markdown ফরম্যাটে সুন্দর পাঠ্য",
                "MCQ/CQ অনুশীলনে সরাসরি যান"
            ]
        }
    }
];

const howItWorks = [
    {
        step: "০১",
        title: "অ্যাকাউন্ট তৈরি করুন",
        description: "ইমেইল বা Google দিয়ে ৩০ সেকেন্ডে Khelba-তে যোগ দিন।",
        Icon: GraduationCap,
        tone: "text-sky-200"
    },
    {
        step: "০২",
        title: "স্তর ও বিষয় বেছে নিন",
        description: "SSC বা HSC, বিজ্ঞান/মানবিক/ব্যবসায় — আপনার পাঠ্যক্রম বেছে নিন।",
        Icon: BookOpen,
        tone: "text-emerald-200"
    },
    {
        step: "০৩",
        title: "পড়ুন ও অনুশীলন করুন",
        description: "নোটস পড়ুন, একাডেমিতে MCQ/CQ অনুশীলন করুন।",
        Icon: Target,
        tone: "text-amber-200"
    },
    {
        step: "০৪",
        title: "ব্যাটলে অংশ নিন",
        description: "বন্ধুদের সাথে লাইভ ব্যাটলে প্রতিদ্বন্দ্বিতা করুন, র‍্যাঙ্কিংয়ে এগিয়ে যান।",
        Icon: Trophy,
        tone: "text-rose-200"
    }
];

/* ────────────────────────────────────────────────────────────── */
/* Sub-components                                                  */
/* ────────────────────────────────────────────────────────────── */
function FeatureCard({ feature }) {
    const { Icon, accent, glow, title, tagline, description, highlights, preview } = feature;
    return (
        <article
            id={feature.id}
            className="group relative isolate overflow-hidden rounded-3xl border border-white/[.09] bg-[#252525] p-6 transition-colors hover:border-white/20 hover:bg-[#28292c] sm:p-8 motion-reduce:transition-none scroll-mt-24"
        >
            <div aria-hidden="true" className={`pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full blur-3xl ${glow}`} />
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

            <div className="relative flex items-start gap-4">
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl border transition-colors group-hover:bg-white/[.1] motion-reduce:transition-none ${accent}`}>
                    <Icon size={22} />
                </span>
                <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-paper/50">{tagline}</p>
                    <h3 className="mt-1 text-2xl font-bold text-white sm:text-3xl">{title}</h3>
                    <p className="mt-3 max-w-2xl text-sm leading-7 text-paper/65 sm:text-base">{description}</p>
                </div>
            </div>

            <div className="relative mt-7 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
                <ul className="space-y-3">
                    {highlights.map(({ icon: HIcon, text }) => (
                        <li key={text} className="flex items-start gap-3 rounded-xl border border-white/[.06] bg-black/[.15] p-3">
                            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${accent}`}>
                                <HIcon size={15} />
                            </span>
                            <span className="pt-1 text-sm leading-6 text-paper/80">{text}</span>
                        </li>
                    ))}
                </ul>

                <aside className="relative overflow-hidden rounded-2xl border border-white/[.1] bg-[#1a1a1f] p-5">
                    <div className="flex items-center justify-between border-b border-white/[.08] pb-3">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
                            <Icon size={14} className={accent.split(" ")[2]} />
                            {preview.title}
                        </span>
                        <span className="text-[10px] text-paper/45">Preview</span>
                    </div>
                    <ol className="mt-4 space-y-2.5">
                        {preview.items.map((item, index) => (
                            <li key={item} className="flex items-start gap-3 text-sm text-paper/75">
                                <span className="bangla-digits grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white/[.06] text-[11px] font-semibold text-paper/60">
                                    {formatBanglaNumber(index + 1)}
                                </span>
                                <span className="pt-0.5">{item}</span>
                            </li>
                        ))}
                    </ol>
                </aside>
            </div>
        </article>
    );
}

/* ────────────────────────────────────────────────────────────── */
/* JSON-LD structured data                                         */
/* ────────────────────────────────────────────────────────────── */
function FeaturesJsonLd() {
    const data = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": "Khelba-র ফিচারসমূহ",
        "description": "Khelba-র একাডেমি, ব্যাটল ও নোটস ফিচারের বিস্তারিত বর্ণনা।",
        "url": "https://khelba.me/features",
        "isPartOf": {
            "@type": "EducationalOrganization",
            "name": "Khelba",
            "url": "https://khelba.me"
        },
        "mainEntity": {
            "@type": "ItemList",
            "itemListElement": features.map((f, i) => ({
                "@type": "ListItem",
                "position": i + 1,
                "name": f.title,
                "description": f.description
            }))
        }
    };
    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
        />
    );
}

/* ────────────────────────────────────────────────────────────── */
/* Page                                                            */
/* ────────────────────────────────────────────────────────────── */
export default function FeaturesPage() {
    return (
        <>
            <FeaturesJsonLd />
            <PublicNavbar />

            {/* Hero */}
            <section className="relative overflow-hidden border-b border-white/[.06]">
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_76%_34%,rgba(68,104,195,.16),transparent_44%),radial-gradient(ellipse_at_8%_80%,rgba(16,185,129,.07),transparent_38%)]" />
                <div className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-10">
                    <div className="max-w-3xl">
                        <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-300/15 bg-indigo-300/[.06] px-3 py-1.5 text-xs font-medium text-indigo-100/85">
                            <Sparkles size={13} className="text-amber-200" aria-hidden="true" />
                            SSC ও HSC শিক্ষার্থীদের জন্য
                        </p>
                        <h1 className="text-[1.875rem] font-bold leading-[1.32] tracking-tight text-white sm:text-[2.5rem] md:text-5xl">
                            Khelba-র <span className="text-indigo-200">সব ফিচার</span> এক নজরে
                        </h1>
                        <p className="mt-5 max-w-2xl text-base leading-8 text-paper/65 sm:text-lg">
                            একাডেমি, ব্যাটল, নোটস — প্রতিটি ফিচার কীভাবে কাজ করে, কী কী সুবিধা পাবেন, সব বিস্তারিত জানুন।
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link href="/register" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#4468c3] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(68,104,195,.2)] transition-colors hover:bg-[#5579d1] motion-reduce:transition-none">
                                শেখা শুরু করুন <ArrowRight size={17} />
                            </Link>
                            <a href="#academy" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/10 px-5 text-sm font-semibold text-paper/85 transition-colors hover:border-white/20 hover:bg-white/[.04] hover:text-white motion-reduce:transition-none">
                                ফিচার দেখুন <ChevronRight size={16} />
                            </a>
                        </div>
                    </div>

                    {/* Stats strip */}
                    <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                        {[
                            { label: "বিষয়", value: formatBanglaNumber(totalSubjects), Icon: BookOpen },
                            { label: "ফিচার", value: "৩টি", Icon: Sparkles },
                            { label: "স্তর", value: "SSC + HSC", Icon: GraduationCap },
                            { label: "বিভাগ", value: "৩টি", Icon: Flame }
                        ].map(({ label, value, Icon }) => (
                            <div key={label} className="rounded-2xl border border-white/[.09] bg-[#252525] p-4">
                                <Icon size={18} className="text-indigo-200" aria-hidden="true" />
                                <p className="bangla-digits mt-2 text-2xl font-bold text-white">{value}</p>
                                <p className="mt-1 text-xs text-paper/55">{label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className="border-b border-white/[.06]">
                <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-10">
                    <div className="mb-10 max-w-2xl">
                        <p className="mb-2 text-xs font-semibold tracking-wide text-indigo-200/80">তিনটি প্রধান ফিচার</p>
                        <h2 className="text-2xl font-semibold leading-snug tracking-tight text-white sm:text-3xl">
                            পড়াশোনার প্রতিটি ধাপে আপনার সাথে
                        </h2>
                        <p className="mt-3 text-sm leading-7 text-paper/55 sm:text-base">
                            শেখা, অনুশীলন ও প্রতিযোগিতা — সব এক প্ল্যাটফর্মে।
                        </p>
                    </div>

                    <div className="space-y-6">
                        {features.map((feature) => (
                            <FeatureCard key={feature.id} feature={feature} />
                        ))}
                    </div>
                </div>
            </section>

            {/* How it works */}
            <section className="border-b border-white/[.06]">
                <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-10">
                    <div className="mb-10 max-w-2xl">
                        <p className="mb-2 text-xs font-semibold tracking-wide text-indigo-200/80">শুরু করুন সহজভাবে</p>
                        <h2 className="text-2xl font-semibold leading-snug tracking-tight text-white sm:text-3xl">
                            ৪টি সহজ ধাপে Khelba-তে যোগ দিন
                        </h2>
                    </div>
                    <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                        {howItWorks.map((step) => (
                            <li key={step.step} className="relative rounded-2xl border border-white/[.09] bg-[#252525] p-5 sm:p-6">
                                <span className={`text-xs font-semibold tracking-[.12em] ${step.tone}`}>{step.step}</span>
                                <div className="mt-3 flex items-center gap-2">
                                    <step.Icon size={18} className={step.tone} aria-hidden="true" />
                                    <h3 className="text-base font-semibold text-white">{step.title}</h3>
                                </div>
                                <p className="mt-2 text-sm leading-6 text-paper/55">{step.description}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* CTA */}
            <section>
                <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-10">
                    <div className="flex flex-col items-start justify-between gap-7 rounded-2xl border border-indigo-200/15 bg-[linear-gradient(115deg,rgba(68,104,195,.13),rgba(37,37,37,.9)_56%)] p-6 sm:flex-row sm:items-center sm:p-9">
                        <div className="max-w-2xl">
                            <p className="text-xs font-semibold text-indigo-200/80">আজ থেকেই শুরু হোক</p>
                            <h2 className="mt-2 text-2xl font-semibold leading-snug text-white sm:text-3xl">
                                আপনার শেখার যাত্রা শুরু হোক আজই।
                            </h2>
                            <p className="mt-3 text-sm leading-6 text-paper/60">
                                একটি অ্যাকাউন্ট তৈরি করে Khelba-এর শিক্ষামূলক অভিজ্ঞতার সঙ্গে যুক্ত হোন।
                            </p>
                        </div>
                        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:min-w-[180px]">
                            <Link href="/register" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4468c3] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#5579d1] motion-reduce:transition-none">
                                অ্যাকাউন্ট তৈরি করুন <ArrowRight size={15} />
                            </Link>
                            <Link href="/login" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/10 px-4 text-sm font-medium text-paper/80 transition-colors hover:bg-white/[.04] hover:text-white motion-reduce:transition-none">
                                লগ ইন করুন
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            <PublicFooter />
        </>
    );
}