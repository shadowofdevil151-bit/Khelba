"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

export default function AcademyCompanionCard({ choices }) {
    const [interaction, setInteraction] = useState(() => choices[0] || null);

    useEffect(() => {
        if (choices.length > 1) {
            setInteraction(choices[Math.floor(Math.random() * choices.length)]);
        }
    }, [choices]);

    if (!interaction) return null;

    return <aside aria-label="একাডেমি থেকে পড়াশোনার অনুপ্রেরণা" className="relative z-10 min-h-[174px] overflow-hidden rounded-2xl border border-cyan-200/15 bg-[#202b31] shadow-[0_16px_38px_rgba(0,0,0,.24)]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_18%_100%,rgba(16,185,129,.20),transparent_58%),radial-gradient(ellipse_at_90%_0%,rgba(99,102,241,.20),transparent_55%)]"/>
        <div className="relative flex min-h-[174px] items-end">
            <div className="relative z-10 w-[68%] pb-4 pl-4 pr-0 pt-4 sm:w-[65%] sm:pb-5 sm:pl-5">
                <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-cyan-100/85 sm:text-[11px]">
                    <Sparkles size={13} className="text-amber-200"/> একাডেমির অনুপ্রেরণা
                </p>
                <div className="rounded-2xl rounded-bl-sm border border-white/70 border-l-[3px] border-l-emerald-500 bg-gradient-to-br from-white to-sky-50 px-3 py-3 shadow-[0_8px_24px_rgba(0,0,0,.22)] sm:px-4">
                    <p className="text-xs font-semibold leading-relaxed text-slate-900 sm:text-sm">{interaction.dialogue}</p>
                </div>
            </div>
            <img
                src={interaction.imageUrl.replace("w_800", "w_480")}
                alt=""
                aria-hidden="true"
                draggable="false"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute bottom-0 right-0 z-0 h-[176px] w-[43%] object-contain object-bottom drop-shadow-[0_8px_18px_rgba(0,0,0,.3)] sm:h-[194px] sm:w-[40%]"
            />
        </div>
    </aside>;
}
