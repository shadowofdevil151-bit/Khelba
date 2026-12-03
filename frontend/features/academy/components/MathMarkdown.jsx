"use client";

import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

const imageMarker = /\[IMG:\s*(https?:\/\/[^\]\s]+)\s*\]/gi;
const optionPrefix = /^(?:\s*[কখগঘ]\s*[).ঃ:-]\s*)+/;

function preserveHtmlAsText() {
    return (tree) => {
        const visit = (node) => {
            if (!Array.isArray(node.children)) return;
            node.children = node.children.map((child) => {
                if (child.type === "html") return { type: "text", value: child.value };
                visit(child);
                return child;
            });
        };
        visit(tree);
    };
}

function stripUnmatchedMathDelimiters(value) {
    const matches = [...value.matchAll(/\\?(\${1,2})/g)];
    const pending = new Map();
    for (const match of matches) {
        if (match[0].startsWith("\\")) continue;
        const token = match[1];
        const index = (match.index ?? 0) + match[0].length - token.length;
        if (pending.has(token)) {
            pending.delete(token);
        } else {
            pending.set(token, index);
        }
    }
    const unmatched = [...pending].map(([token, index]) => ({ index, length: token.length }))
        .sort((left, right) => left.index - right.index);
    if (!unmatched.length) return value;
    let result = "";
    let cursor = 0;
    for (const { index, length } of unmatched) {
        result += value.slice(cursor, index);
        cursor = index + length;
    }
    return result + value.slice(cursor);
}

function isInsideMath(value, index) {
    const pending = new Set();
    for (const match of value.slice(0, index).matchAll(/\\?(\${1,2})/g)) {
        if (match[0].startsWith("\\")) continue;
        const delimiter = match[1];
        if (pending.has(delimiter)) pending.delete(delimiter);
        else pending.add(delimiter);
    }
    return [...pending].some((delimiter) => value.indexOf(delimiter, index) !== -1);
}

function normalizeRepeatedUnitVariants(value) {
    const number = "[0-9০-৯]+(?:[.,][0-9০-৯]+)?";
    const unit = "[A-Za-zµμΩ°]+(?:/[A-Za-zµμΩ°]+)*";
    const pattern = new RegExp(
        String.raw`(${number}\s*${unit})\s*(\$?)(${number}\\\s*\\text\{(?:${unit})\})(\$?)\s*(${number}\s*${unit})`,
        "g"
    );
    const normalize = (text) => text
        .replace(/\\\s+/g, " ")
        .replace(/\\text\{([^{}]*)\}/g, "$1")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();

    return value.replace(pattern, (match, before, opening, math, closing, after) => {
        if (opening !== closing || normalize(before) !== normalize(math) || normalize(math) !== normalize(after)) {
            return match;
        }
        return `$${math.trim()}$`;
    });
}

function normalizeBareTexUnits(value) {
    const number = "[0-9০-৯]+(?:[.,][0-9০-৯]+)?";
    const unit = "[A-Za-zµμΩ°]+(?:/[A-Za-zµμΩ°]+)*";
    const pattern = new RegExp(String.raw`(${number}\\\s*\\text\{(?:${unit})\})`, "g");
    return value.replace(pattern, (match, expression, offset, source) =>
        isInsideMath(source, offset) ? match : `$${expression}$`
    );
}

function normalizeMathSource(value) {
    const delimited = value
        .replace(/\\\(([\s\S]+?)\\\)/g, (_, expression) => `$${expression}$`)
        .replace(/\\\[([\s\S]+?)\\\]/g, (_, expression) => `$$${expression}$$`);
    const matrix = /([A-Za-z]\s*=\s*)?((?:\\left\s*(?:\[|\()\s*)?\\begin\{(bmatrix|pmatrix|Bmatrix|vmatrix|Vmatrix|matrix|smallmatrix|array)\}(?:\{[^{}]*\})?[\s\S]*?\\end\{\3\}(?:\s*\\right\s*(?:\]|\)))?)/g;
    return normalizeBareTexUnits(normalizeRepeatedUnitVariants(delimited)).replace(matrix, (expression, prefix = "", _whole, _environment, offset, source) =>
        isInsideMath(source, offset + prefix.length) ? expression : `$${prefix}${_whole}$`
    );
}

export function isSafeImageUrl(value) {
    try {
        return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
        return false;
    }
}

export function normalizeOption(value) {
    return String(value ?? "").replace(optionPrefix, "");
}

function markdownComponents(option, compact) {
    return {
        p: ({ children }) => option
            ? <span>{children}</span>
            : <p className="mb-2 last:mb-0 whitespace-pre-wrap">{children}</p>,
        code: ({ children, className }) => <code className={`rounded bg-black/25 px-1 py-0.5 font-mono text-[.9em] text-sky-200 ${className || ""}`}>{children}</code>,
        pre: ({ children }) => <pre className="my-2 max-w-full overflow-x-auto rounded-lg bg-black/30 p-3 text-xs text-zinc-200">{children}</pre>,
        a: ({ href, children }) => <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel={href?.startsWith("http") ? "noreferrer" : undefined} className="text-sky-300 underline decoration-sky-300/40 underline-offset-2">{children}</a>,
        img: ({ src, alt }) => isSafeImageUrl(src) ? <img
            src={src}
            alt={alt || "প্রশ্নের চিত্র"}
            loading="lazy"
            decoding="async"
            className={`mx-auto my-2 h-auto max-w-full rounded-lg bg-white p-2 object-contain ${compact ? "max-h-36" : "max-h-80"}`}
        /> : null,
        ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
        ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>,
        li: ({ children }) => <li>{children}</li>,
        blockquote: ({ children }) => <blockquote className="my-2 border-l-2 border-sky-500/40 pl-3 text-zinc-300">{children}</blockquote>,
        table: ({ children }) => <div className="my-2 max-w-full overflow-x-auto"><table className="border-collapse text-left">{children}</table></div>
    };
}

export default function MathMarkdown({ value, option = false, compact = false, imageUrl }) {
    const source = option ? normalizeOption(value) : String(value ?? "");
    const text = stripUnmatchedMathDelimiters(normalizeMathSource(source));
    const parts = [];
    let lastIndex = 0;

    for (const match of text.matchAll(imageMarker)) {
        const index = match.index ?? 0;
        if (index > lastIndex) parts.push({ type: "text", value: text.slice(lastIndex, index), key: `text-${lastIndex}` });
        if (isSafeImageUrl(match[1])) parts.push({ type: "image", value: match[1], key: `image-${index}` });
        lastIndex = index + match[0].length;
    }
    if (lastIndex < text.length || parts.length === 0) {
        parts.push({ type: "text", value: text.slice(lastIndex), key: `text-${lastIndex}` });
    }

    return (
        <>
            <div className="min-w-0 break-words [&_.katex-display]:max-w-full [&_.katex-display]:overflow-x-auto">
                {parts.map((part) => part.type === "image"
                    ? <div key={part.key} className="my-2">
                        <img
                            src={part.value}
                            alt="প্রশ্নের চিত্র"
                            loading="lazy"
                            decoding="async"
                            className={`mx-auto h-auto max-w-full rounded-lg bg-white p-2 object-contain ${compact ? "max-h-36" : "max-h-80"}`}
                        />
                    </div>
                    : <ReactMarkdown
                        key={part.key}
                        remarkPlugins={[remarkMath, remarkGfm, preserveHtmlAsText]}
                        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: "ignore" }]]}
                        components={markdownComponents(option, compact)}
                    >{part.value}</ReactMarkdown>)}
            </div>
            {isSafeImageUrl(imageUrl) && (
                <img
                    src={imageUrl}
                    alt="প্রশ্নের চিত্র"
                    loading="lazy"
                    decoding="async"
                    className="mx-auto mt-4 h-auto max-h-96 max-w-full rounded-xl bg-white p-2 object-contain"
                />
            )}
        </>


    );
}