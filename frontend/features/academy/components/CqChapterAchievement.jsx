import { Heart, Sparkles } from "lucide-react";

export default function CqChapterAchievement({ completed, total }) {
    if (!total || completed < total) return null;

    return <section className="relative isolate mb-6 overflow-hidden rounded-2xl border border-rose-200/25 bg-gradient-to-br from-amber-300/[.12] via-rose-400/[.09] to-fuchsia-400/[.12] p-px shadow-[0_8px_36px_rgba(244,114,182,.12)]">
        <div aria-hidden="true" className="pointer-events-none absolute -left-10 -top-12 z-0 h-36 w-36 rounded-full bg-amber-300/15 blur-3xl motion-safe:animate-pulse motion-reduce:animate-none"/>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 right-8 z-0 h-40 w-40 rounded-full bg-rose-300/15 blur-3xl motion-safe:animate-pulse motion-reduce:animate-none [animation-delay:1.2s]"/>
        <div className="relative z-10 flex items-center gap-3 rounded-[15px] bg-[#19171b]/85 p-4 sm:gap-4 sm:p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-rose-200/25 bg-gradient-to-br from-rose-200/15 to-amber-200/10 text-rose-100 sm:h-12 sm:w-12">
                <Heart size={21} fill="currentColor"/>
            </span>
            <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold tracking-wide text-amber-200/85">তোমার পরিশ্রমের ফল</p>
                <h2 className="mt-1 text-sm font-bold text-white sm:text-base">সব ইউনিক CQ শেষ — তুমি পেরেছ!</h2>
                <p className="mt-1 text-xs leading-relaxed text-white/65">নিজের ওপর গর্ব করো। এই অধ্যায়ে তুমি দারুণ এগিয়েছ।</p>
            </div>
            <Sparkles className="shrink-0 text-amber-200/90" size={19}/>
        </div>
    </section>;
}
