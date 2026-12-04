
"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
    ArrowLeft,
    CheckCircle2,
    CircleAlert,
    Eye,
    EyeOff,
    LoaderCircle,
    LockKeyhole,
    ShieldCheck,
} from "lucide-react";

import { api } from "@/lib/api";

function getResetError(error) {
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

    // Use the actual API error message for client errors.
    // The API wrapper obtains this from the backend response.
    return error.message ||
        "পাসওয়ার্ড পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।";
}

export default function ResetPasswordPage() {
    const searchParams = useSearchParams();
    const token = searchParams.get("token");

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const requestLock = useRef(false);

    const updatePassword = (value, setter) => {
        setter(value);

        if (error) {
            setError("");
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (requestLock.current || loading) return;

        if (!token) {
            setError("পাসওয়ার্ড রিসেট লিংকটি বৈধ নয়।");
            return;
        }

        if (password !== confirmPassword) {
            setError("দুটি পাসওয়ার্ড মিলছে না।");
            return;
        }

        requestLock.current = true;
        setLoading(true);
        setError("");

        try {
            await api(
                `/auth/reset-password/${encodeURIComponent(token)}`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        password,
                    }),
                }
            );

            setSuccess(true);

            // Clear the password values after successful submission.
            setPassword("");
            setConfirmPassword("");

        } catch (requestError) {
            setError(getResetError(requestError));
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

                {success ? (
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
                            পাসওয়ার্ড পরিবর্তন হয়েছে
                        </h1>

                        <p className="mt-3 text-sm leading-7 text-paper/60">
                            আপনার নতুন পাসওয়ার্ড সফলভাবে সেট করা হয়েছে।
                            এখন নতুন পাসওয়ার্ড দিয়ে লগ ইন করুন।
                        </p>

                        <Link
                            href="/login"
                            className="primary mt-7 flex h-[52px] w-full items-center justify-center gap-2 text-base"
                        >
                            লগ ইন করুন
                        </Link>
                    </div>
                ) : !token ? (
                    /* Missing token state */
                    <div className="py-5 text-center">
                        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-amber-400/20 bg-amber-400/10">
                            <CircleAlert
                                size={34}
                                className="text-amber-300"
                                aria-hidden="true"
                            />
                        </div>

                        <h1 className="mt-6 text-2xl font-bold text-paper">
                            রিসেট লিংক পাওয়া যায়নি
                        </h1>

                        <p className="mt-3 text-sm leading-7 text-paper/60">
                            এই পৃষ্ঠায় আসার জন্য একটি বৈধ রিসেট লিংক প্রয়োজন।
                            নতুন একটি লিংক অনুরোধ করুন।
                        </p>

                        <Link
                            href="/forgot-password"
                            className="primary mt-7 flex h-[52px] w-full items-center justify-center text-base"
                        >
                            নতুন রিসেট লিংক নিন
                        </Link>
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
                            অ্যাকাউন্ট সুরক্ষা
                        </div>

                        <h1 className="text-3xl font-bold leading-tight text-paper">
                            নতুন পাসওয়ার্ড তৈরি করুন
                        </h1>

                        <p className="mt-3 text-sm leading-7 text-paper/60">
                            আপনার অ্যাকাউন্টের জন্য একটি নতুন পাসওয়ার্ড নির্বাচন করুন।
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

                                <span>{error}</span>
                            </div>
                        )}

                        <form
                            onSubmit={handleSubmit}
                            aria-busy={loading}
                            className="mt-6 space-y-4"
                        >
                            {/* New password */}
                            <div className="space-y-2">
                                <label
                                    htmlFor="new-password"
                                    className="block text-sm font-medium text-paper/80"
                                >
                                    নতুন পাসওয়ার্ড
                                </label>

                                <div className="relative">
                                    <LockKeyhole
                                        size={18}
                                        aria-hidden="true"
                                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-paper/40"
                                    />

                                    <input
                                        id="new-password"
                                        name="new-password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="new-password"
                                        placeholder="নতুন পাসওয়ার্ড লিখুন"
                                        required
                                        disabled={loading}
                                        value={password}
                                        onChange={(event) =>
                                            updatePassword(
                                                event.target.value,
                                                setPassword
                                            )
                                        }
                                        className="field h-[52px] w-full pl-11 pr-12 text-base disabled:cursor-not-allowed disabled:opacity-60"
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword((previous) => !previous)
                                        }
                                        disabled={loading}
                                        aria-label={
                                            showPassword
                                                ? "পাসওয়ার্ড লুকান"
                                                : "পাসওয়ার্ড দেখান"
                                        }
                                        aria-pressed={showPassword}
                                        className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg text-paper/55 transition-colors hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-brass-300/60 disabled:opacity-50"
                                    >
                                        {showPassword ? (
                                            <EyeOff size={18} aria-hidden="true" />
                                        ) : (
                                            <Eye size={18} aria-hidden="true" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            {/* Confirm password */}
                            <div className="space-y-2">
                                <label
                                    htmlFor="confirm-password"
                                    className="block text-sm font-medium text-paper/80"
                                >
                                    পাসওয়ার্ড নিশ্চিত করুন
                                </label>

                                <div className="relative">
                                    <ShieldCheck
                                        size={18}
                                        aria-hidden="true"
                                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-paper/40"
                                    />

                                    <input
                                        id="confirm-password"
                                        name="confirm-password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="new-password"
                                        placeholder="আবার পাসওয়ার্ড লিখুন"
                                        required
                                        disabled={loading}
                                        value={confirmPassword}
                                        onChange={(event) =>
                                            updatePassword(
                                                event.target.value,
                                                setConfirmPassword
                                            )
                                        }
                                        className="field h-[52px] w-full pl-11 pr-4 text-base disabled:cursor-not-allowed disabled:opacity-60"
                                    />
                                </div>
                            </div>

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={
                                    loading ||
                                    !password ||
                                    !confirmPassword
                                }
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
                                    ? "পাসওয়ার্ড পরিবর্তন হচ্ছে…"
                                    : "পাসওয়ার্ড পরিবর্তন করুন"}
                            </button>
                        </form>
                    </>
                )}
            </section>
        </main>
    );
}
