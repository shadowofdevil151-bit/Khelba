
"use client";

import { memo } from "react";
import { Check, X } from "lucide-react";
import dynamic from "next/dynamic";

const statementIndexes = ["i", "ii", "iii", "iv"];
const statementPrefix = /^(?:\s*(?:\(?[ivxlcdm]+\)?|[০-৯0-9]+|[কখগঘ])\s*[).ঃ:-]\s*)+/i;

function hasQuestionContext(value) {
    if (value == null) return false;
    if (typeof value !== "string") return true;
    const context = value.trim();
    return context !== "" && context !== "null";
}

// Dynamically load MathMarkdown to keep its heavy dependencies out
// of pages that only need the lightweight MCQ components.
const MathMarkdown = dynamic(() => import("./MathMarkdown"), {
    ssr: false,
    loading: () => (
        <span className="inline-block animate-pulse bg-white/10 h-4 w-24 rounded" />
    )
});

export const McqContent = memo(function McqContent({
    value,
    option = false,
    compact = false
}) {
    return (
        <MathMarkdown
            value={value}
            option={option}
            compact={compact}
        />
    );
});

export const McqPrompt = memo(function McqPrompt({
    question,
    large = false
}) {
    const showContext = hasQuestionContext(question.context);

    return (
        <>
            {showContext && (
                <div className={`mb-5 rounded-xl border border-white/10 bg-white/[.03] p-4 leading-relaxed text-zinc-300 sm:p-5 ${large ? "text-base sm:text-lg" : "text-sm leading-7"}`}>
                    <div className="mb-2 text-xs font-semibold text-zinc-500">
                        উদ্দীপক
                    </div>
                    <MathMarkdown value={question.context} />
                </div>
            )}

            <div className={large
                ? "text-xl font-semibold leading-snug text-white sm:text-2xl"
                : "text-base font-medium leading-relaxed text-zinc-100 md:text-[17px]"
            }>
                <MathMarkdown
                    value={question.question}
                    imageUrl={question.image?.url}
                />
            </div>

            {question.sub_statements?.length > 0 && (
                <div className="mt-5 space-y-3 rounded-xl border border-white/10 bg-[#191c23] p-4 sm:p-5">
                    {question.sub_statements.map((statement, index) => (
                        <div
                            key={`${index}-${statement}`}
                            className={`flex items-start gap-3 leading-7 text-zinc-200 ${large ? "text-base sm:text-lg" : "text-sm md:text-base"}`}
                        >
                            <span className="mt-0.5 grid h-6 min-w-6 place-items-center rounded-md border border-sky-500/20 bg-sky-500/10 px-1 text-[11px] font-semibold text-sky-300">
                                {statementIndexes[index] || index + 1}
                            </span>

                            <div className="min-w-0 flex-1">
                                <MathMarkdown
                                    value={String(statement).replace(statementPrefix, "")}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {question.sub_question && (
                <div className={`mt-5 rounded-xl border border-white/10 bg-white/[.03] p-4 leading-7 text-zinc-200 sm:p-5 ${large ? "text-base sm:text-lg" : "text-sm"}`}>
                    <div className="mb-2 text-xs font-semibold text-zinc-500">
                        প্রশ্ন
                    </div>
                    <MathMarkdown value={question.sub_question} />
                </div>
            )}
        </>
    );
});

export const McqOptionBody = memo(function McqOptionBody({
    value,
    label,
    selected = false,
    status = "selected",
    large = false
}) {
    const toneClasses = {
        selected: "bg-sky-500 text-white",
        correct: "bg-emerald-500 text-white",
        incorrect: "bg-rose-500 text-white"
    };

    const statusClasses = {
        selected: "text-sky-300",
        correct: "text-emerald-300",
        incorrect: "text-rose-300"
    };

    return (
        <>
            <span className={`grid ${large ? "h-8 w-8 text-sm" : "h-7 w-7 text-xs"} shrink-0 place-items-center rounded-lg font-semibold ${selected ? toneClasses[status] : "bg-white/5 text-zinc-400"}`}>
                {label}
            </span>

            <div className={`min-w-0 flex-1 leading-6 ${large ? "text-base sm:text-lg" : "text-sm md:text-base"}`}>
                <MathMarkdown value={value} option compact />
            </div>

            {selected && (
                <span className={`shrink-0 ${statusClasses[status]}`}>
                    {status === "incorrect"
                        ? <X size={16} />
                        : <Check size={16} />
                    }
                </span>
            )}
        </>
    );
});
