"use client";
import { useEffect, useState } from "react";
import { X, LogIn, UserPlus } from "lucide-react";
import Link from "next/link";

export default function AuthGateModal() {
    const [isOpen, setIsOpen] = useState(false);
    const [message, setMessage] = useState("এই ফিচার ব্যবহার করতে লগ ইন করুন।");

    useEffect(() => {
        const handler = (event) => {
            setMessage(event.detail?.message || "এই ফিচার ব্যবহার করতে লগ ইন করুন।");
            setIsOpen(true);
        };
        window.addEventListener("auth:require-login", handler);
        return () => window.removeEventListener("auth:require-login", handler);
    }, []);

    if (!isOpen) return null;

    const handleClose = () => setIsOpen(false);

    return (
        <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
            onClick={handleClose}
        >
            <div
                className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#2a2a2a] p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-3">
                    <div className="grid h-12 w-12 place-items-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
                        <LogIn size={22} />
                    </div>
                    <button
                        onClick={handleClose}
                        className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                        aria-label="বন্ধ করুন"
                    >
                        <X size={18} />
                    </button>
                </div>

                <h2 className="mt-4 text-xl font-bold text-white">লগ ইন প্রয়োজন</h2>
                <p className="mt-2 text-sm leading-6 text-zinc-300">{message}</p>

                <div className="mt-6 grid grid-cols-2 gap-3">
                    <Link
                        href="/login"
                        onClick={handleClose}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4468c3] px-4 text-sm font-semibold text-white transition hover:bg-[#5579d1] active:scale-95"
                    >
                        <LogIn size={16} />
                        লগ ইন
                    </Link>
                    <Link
                        href="/register"
                        onClick={handleClose}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-4 text-sm font-semibold text-zinc-200 transition hover:bg-white/[.08] active:scale-95"
                    >
                        <UserPlus size={16} />
                        সাইন আপ
                    </Link>
                </div>
            </div>
        </div>
    );
}