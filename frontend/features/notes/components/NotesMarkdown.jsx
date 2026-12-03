"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

export default function NotesMarkdown({ content }) {
    return (
        <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
            components={{
                img: ({ src, alt }) => (
                    <figure>
                        <img
                            src={src}
                            alt={alt || ""}
                            loading="lazy"
                            decoding="async"
                            className="w-full max-w-[440px] max-h-[300px] object-contain rounded-xl border border-white/10 bg-[#18181c] p-2 mx-auto"
                        />
                        {alt && <figcaption className="mt-1.5 text-center text-[11.5px] text-paper/55">{alt}</figcaption>}
                    </figure>
                ),
                a: ({ href, children }) => (
                    <a 
                        href={href} 
                        target={href?.startsWith("http") ? "_blank" : undefined} 
                        rel={href?.startsWith("http") ? "noreferrer" : undefined}
                    >
                        {children}
                    </a>
                ),
                table: ({ children }) => <div className="notes-table-wrap"><table>{children}</table></div>
            }}
        >
            {content}
        </ReactMarkdown>
    );
}