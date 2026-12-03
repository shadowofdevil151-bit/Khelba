"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export default function ScrollToTopButton() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const updateVisibility = () => {
            const shouldShow = window.scrollY > 420;
            setVisible((current) => current === shouldShow ? current : shouldShow);
        };

        updateVisibility();
        window.addEventListener("scroll", updateVisibility, { passive: true });
        return () => window.removeEventListener("scroll", updateVisibility);
    }, []);

    if (!visible) return null;

    return <button
        type="button"
        aria-label="পৃষ্ঠার শুরুতে যান"
        title="উপরে যান"
        onClick={() => {
            const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
        }}
        className="fixed bottom-8 right-6 z-40 grid h-12 w-12 place-items-center rounded-full border border-sky-200/20 bg-[#141923]/90 text-sky-100 shadow-[0_8px_28px_rgba(0,0,0,.4),0_0_20px_rgba(56,189,248,.12)] backdrop-blur-xl transition duration-200 hover:-translate-y-1 hover:border-sky-200/40 hover:bg-sky-300/15 hover:shadow-[0_10px_32px_rgba(0,0,0,.45),0_0_24px_rgba(56,189,248,.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141923] motion-reduce:transition-none sm:bottom-6 sm:right-6"
    >
        <ArrowUp size={19} strokeWidth={2.5}/>
    </button>;
}
