
"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
    ArrowLeft,
    CheckCircle2,
    CircleAlert,
    LoaderCircle,
    Mail,
} from "lucide-react";

import { api } from "@/lib/api";

function getRequestError(error) {
    if (error?.name === "TimeoutError") {
        return "অনুরোধ করতে বেশি সময় লাগছে। আবার চেষ্টা করুন।";
    }

    if (error?.status === 429) {
        return "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।";
    }

    if (error?.status >= 500) {
        return "সার্ভারে সাময়িক সমস্যা হচ্ছে। পরে আবার চেষ্টা করুন।";
    }

    if (!error?.status) {
        return "সার্ভারের সাথে সংযোগ করা যাচ্ছে না। ইন্টারনেট সংযোগ পরীক্ষা করুন।";
    }

    return "ইমেইল পাঠানোর অনুরোধ সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।";
}

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [submitted, setSubmitted] = useState(false);

    const requestLock = useRef(false);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (requestLock.current || loading) return;

        requestLock.current = true;
        setLoading(true);
        setError("");

        try {
            await api("/auth/forgot-password", {
                method: "POST",
                body: JSON.stringify({
                    email: email.trim(),
                }),
            });

            // Always show the same success state.
            // The backend intentionally avoids revealing
            // whether an account exists.
            setSubmitted(true);
        } catch (requestError) {
            setError(getRequestError(requestError));
        } finally {
            requestLock.current = false;
            setLoading(false);
        }
    };

    return (
        <main className="relative grid min-h-[100dvh] place-items-center overflow-hidden bg-[#202020] px-5 py-10">

            {/* Background decoration */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(68,104,195,0.18),transparent_65%)]"
            />

            <section className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#2a2a2a] p-6 shadow-2xl sm:p-8">

                {/* Branding */}
                <div className="mb-8 flex items-center gap-2.5">
                    <span className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-2xl shadow-lg shadow-lime-300/10">
                        <Image src="/logo.webp" alt="" aria-hidden="true" width={780} height={756} sizes="80px" className="absolute left-1/2 top-1/2 h-[180%] w-[180%] max-w-none -translate-x-1/2 -translate-y-1/2 object-cover"/>
                    </span>

                    <span className="text-lg font-semibold tracking-wide text-white">
                        Khelba
                    </span>
                </div>

                {submitted ? (
                    /* Success state */
                    <div className="py-5 text-center">
                        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10">
                            <CheckCircle2
                                size={34}
                                className="text-emerald-400"
                                aria-hidden="true"
                            />
                        </div>

                        <h1 className="mt-6 text-2xl font-bold text-paper">
                            অনুরোধ গ্রহণ করা হয়েছে
                        </h1>

                        <p className="mt-3 text-sm leading-7 text-paper/65">
                            যদি এই ইমেইলে একটি পাসওয়ার্ডযুক্ত Khelba অ্যাকাউন্ট থাকে,
                            তাহলে পাসওয়ার্ড রিসেট করার লিংক পাঠানো হয়েছে।
                        </p>

                        <div className="mt-5 rounded-xl border border-white/10 bg-white/[.03] p-4 text-left">
                            <p className="text-sm font-medium text-paper/80">
                                পরবর্তী করণীয়
                            </p>

                            <ul className="mt-3 space-y-2 text-xs leading-6 text-paper/55">
                                <li>
                                    • আপনার ইমেইল ইনবক্স পরীক্ষা করুন।
                                </li>
                                <li>
                                    • ইমেইল না পেলে Spam বা Junk ফোল্ডার দেখুন।
                                </li>
                                <li>
                                    • রিসেট লিংকটি খুলে নতুন পাসওয়ার্ড তৈরি করুন।
                                </li>
                            </ul>
                        </div>

                        <p className="mt-5 break-all text-xs text-paper/45">
                            {email.trim()}
                        </p>

                        <button
                            type="button"
                            onClick={() => {
                                setSubmitted(false);
                                setError("");
                            }}
                            className="mt-6 w-full rounded-xl border border-white/10 bg-white/[.03] px-4 py-3 text-sm font-semibold text-paper/80 transition-colors hover:bg-white/[.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-brass-300/60"
                        >
                            অন্য ইমেইল ব্যবহার করুন
                        </button>
                    </div>
                ) : (
                    <>
                        <Link
                            href="/login"
                            className="mb-6 inline-flex items-center gap-2 text-sm text-paper/55 transition-colors hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-brass-300/60"
                        >
                            <ArrowLeft size={16} aria-hidden="true" />
                            লগ ইন পাতায় ফিরে যান
                        </Link>

                        <div className="eyebrow mb-3">
                            অ্যাকাউন্ট পুনরুদ্ধার
                        </div>

                        <h1 className="text-3xl font-bold leading-tight text-paper">
                            পাসওয়ার্ড ভুলে গেছেন?
                        </h1>

                        <p className="mt-3 text-sm leading-7 text-paper/60">
                            আপনার অ্যাকাউন্টের ইমেইল ঠিকানা লিখুন।
                            পাসওয়ার্ড পরিবর্তনের জন্য একটি নিরাপদ লিংক পাঠানো হবে।
                        </p>

                        {error && (
                            <div
                                role="alert"
                                aria-live="polite"
                                className="mt-5 flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm leading-5 text-red-200"
                            >
                                <CircleAlert
                                    size={18}
                                    className="mt-0.5 shrink-0"
                                    aria-hidden="true"
                                />
                                {error}
                            </div>
                        )}

                        <form
                            onSubmit={handleSubmit}
                            aria-busy={loading}
                            className="mt-6 space-y-4"
                        >
                            <div className="space-y-2">
                                <label
                                    htmlFor="forgot-email"
                                    className="block text-sm font-medium text-paper/80"
                                >
                                    ইমেইল ঠিকানা
                                </label>

                                <div className="relative">
                                    <Mail
                                        size={18}
                                        aria-hidden="true"
                                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-paper/40"
                                    />

                                    <input
                                        id="forgot-email"
                                        name="email"
                                        type="email"
                                        required
                                        autoComplete="email"
                                        autoCapitalize="none"
                                        autoCorrect="off"
                                        spellCheck={false}
                                        inputMode="email"
                                        placeholder="আপনার ইমেইল লিখুন"
                                        disabled={loading}
                                        value={email}
                                        onChange={(event) => {
                                            setEmail(event.target.value);
                                            setError("");
                                        }}
                                        className="field h-[52px] w-full pl-11 pr-4 text-base disabled:cursor-not-allowed disabled:opacity-60"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading || !email.trim()}
                                className="primary flex h-[52px] w-full items-center justify-center gap-2 text-base disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading && (
                                    <LoaderCircle
                                        size={18}
                                        aria-hidden="true"
                                        className="animate-spin motion-reduce:animate-none"
                                    />
                                )}

                                {loading
                                    ? "অনুরোধ পাঠানো হচ্ছে…"
                                    : "রিসেট লিংক পাঠান"}
                            </button>
                        </form>
                    </>
                )}
            </section>
        </main>
    );
}
