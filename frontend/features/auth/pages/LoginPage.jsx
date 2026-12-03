
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
    Eye,
    EyeOff,
    LockKeyhole,
    Mail,
    LoaderCircle,
    CircleAlert,
} from "lucide-react";

import { useAuth } from "@/hooks/useAuth";

const DEFAULT_REDIRECT = "/dashboard";

/**
 * Only accept internal, same-origin destinations.
 */
function sanitizeRedirect(value) {
    if (typeof value !== "string") return null;

    const candidate = value.trim();

    if (
        !candidate.startsWith("/") ||
        candidate.startsWith("//")
    ) {
        return null;
    }

    try {
        const url = new URL(candidate, window.location.origin);

        if (url.origin !== window.location.origin) {
            return null;
        }

        return `${url.pathname}${url.search}${url.hash}`;
    } catch {
        return null;
    }
}

/**
 * Read and consume the post-authentication destination.
 */
function consumeRedirect() {
    let queryNext = null;
    let storedNext = null;

    try {
        queryNext = new URLSearchParams(
            window.location.search
        ).get("next");
    } catch {
        // Ignore malformed URL state.
    }

    try {
        storedNext = sessionStorage.getItem("auth:next");
        sessionStorage.removeItem("auth:next");
    } catch {
        // Browser storage might be unavailable.
    }

    return (
        sanitizeRedirect(queryNext) ||
        sanitizeRedirect(storedNext) ||
        DEFAULT_REDIRECT
    );
}

/**
 * Preserve the destination before navigating to Google.
 */
function preserveOAuthRedirect() {
    try {
        const next = new URLSearchParams(
            window.location.search
        ).get("next");

        const safeNext = sanitizeRedirect(next);

        if (safeNext) {
            sessionStorage.setItem("auth:next", safeNext);
        }
    } catch {
        // OAuth can continue without redirect persistence.
    }
}

/**
 * Never expose raw backend errors.
 * Keep authentication failures generic.
 */
function getLoginError(error) {
    // Check if this is an "unverified account" error
    const bodyMessage = (
        error?.body?.message ||
        error?.body?.data?.message ||
        error?.message ||
        ""
    ).toLowerCase();

    const isUnverified =
        error?.status === 403 ||
        bodyMessage.includes("verify") ||
        bodyMessage.includes("verification") ||
        bodyMessage.includes("verified") ||
        bodyMessage.includes("যাচাই");

    if (isUnverified) {
        return {
            type: "unverified",
            message: "আপনার ইমেইল এখনো যাচাই করা হয়নি। ইমেইল চেক করুন অথবা নতুন যাচাইকরণ লিংক নিন।",
        };
    }

    // Existing error handling
    if (error?.name === "TimeoutError") {
        return { type: "generic", message: "সংযোগ করতে বেশি সময় লাগছে। আবার চেষ্টা করুন।" };
    }
    if (error?.status === 429) {
        return { type: "generic", message: "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" };
    }
    if (typeof error?.status === "number" && error.status >= 500) {
        return { type: "generic", message: "সার্ভারে সাময়িক সমস্যা হচ্ছে। পরে আবার চেষ্টা করুন।" };
    }
    if (!error?.status) {
        return { type: "generic", message: "সার্ভারের সাথে সংযোগ করা যাচ্ছে না। ইন্টারনেট সংযোগ পরীক্ষা করুন।" };
    }
    return { type: "generic", message: "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।" };
}

export default function LoginPage() {
    const router = useRouter();

    const {
        login,
        googleLogin,
        user,
        ready,
        authUnavailable,
        retryAuth,
    } = useAuth();

    const [form, setForm] = useState({
        email: "",
        password: "",
    });

    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [retryingSession, setRetryingSession] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const actionLock = useRef(false);
    const redirectStarted = useRef(false);

    const isBusy = loading || googleLoading;

    /**
     * Handle OAuth errors returned by the backend.
     *
     * Current backend failure URL:
     * /login?error=Unauthorized
     */
    useEffect(() => {
        const url = new URL(window.location.href);
        const oauthError = url.searchParams.get("error");

        if (!oauthError) return;

        setError(
            "গুগল দিয়ে লগ ইন সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।"
        );

        url.searchParams.delete("error");

        window.history.replaceState(
            window.history.state,
            "",
            `${url.pathname}${url.search}${url.hash}`
        );
    }, []);

    /**
     * Redirect authenticated users.
     *
     * Wait until the login operation finishes so that
     * AuthProvider has stored the intended destination.
     */
    useEffect(() => {
        if (!ready || !user || loading || redirectStarted.current) {
            return;
        }

        redirectStarted.current = true;

        router.replace(consumeRedirect());
    }, [ready, user, loading, router]);

    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value,
        }));

        if (error) {
            setError("");
        }
    };

    /**
     * Email/password login.
     */

    // ...

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (actionLock.current || isBusy) return;
        actionLock.current = true;
        setError(null);
        setLoading(true);
        try {
            await login({
                email: form.email.trim(),
                password: form.password,
            });
        } catch (err) {
            setError(getLoginError(err));
        } finally {
            actionLock.current = false;
            setLoading(false);
        }
    };

    /**
     * Google OAuth.
     */
    const handleGoogleLogin = () => {
        if (actionLock.current || isBusy) return;

        actionLock.current = true;

        setError("");
        setGoogleLoading(true);

        preserveOAuthRedirect();

        try {
            googleLogin();
        } catch {
            actionLock.current = false;
            setGoogleLoading(false);

            setError(
                "Google দিয়ে লগ ইন শুরু করা যায়নি। আবার চেষ্টা করুন।"
            );
        }
    };

    /**
     * Retry a failed session restoration.
     */
    const handleRetrySession = async () => {
        if (retryingSession) return;

        setRetryingSession(true);

        try {
            await retryAuth();
        } finally {
            setRetryingSession(false);
        }
    };

    /**
     * Prevent showing the login form before authentication
     * restoration has completed.
     */
    if (!ready || user) {
        return (
            <main className="grid min-h-[100dvh] place-items-center bg-[#202020] px-5">
                <div
                    role="status"
                    className="flex flex-col items-center gap-4 text-center"
                >
                    <LoaderCircle
                        size={30}
                        aria-hidden="true"
                        className="animate-spin motion-reduce:animate-none text-brass-300"
                    />

                    <p className="text-sm text-paper/60">
                        {user
                            ? "আপনাকে নিয়ে যাওয়া হচ্ছে…"
                            : "আপনার সেশন যাচাই করা হচ্ছে…"}
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="relative flex min-h-[100dvh] flex-col bg-[#202020] px-5 pb-8 pt-8 sm:grid sm:min-h-screen sm:place-items-center sm:px-4 sm:py-10">

            {/* Background decoration */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(68,104,195,0.16),transparent_65%)] sm:hidden"
            />

            <section className="relative flex w-full flex-1 flex-col justify-between sm:mx-auto sm:max-w-md sm:flex-none sm:rounded-2xl sm:border sm:border-white/10 sm:bg-[#2a2a2a] sm:p-8 sm:shadow-md">

                {/* Branding */}
                <div>
                    <div className="mb-6 flex items-center gap-2.5">
                        <span
                            aria-hidden="true"
                            className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brass-200 to-brass-400 font-serif text-2xl font-bold text-ink-950 shadow-lg shadow-brass-400/15"
                        >
                            K
                        </span>

                        <span className="text-lg font-semibold tracking-wide text-white">
                            Khelba
                        </span>
                    </div>

                    <div className="eyebrow mb-3">
                        আবার স্বাগতম
                    </div>

                    <h1 className="text-[28px] font-bold leading-[1.25] text-paper sm:font-serif sm:text-4xl">
                        আপনার পড়ার জায়গায় ফিরুন।
                    </h1>

                    <p className="mt-2 text-sm text-paper/60 sm:text-base">
                        শান্ত পরিবেশে অনুশীলন করুন ও প্রতিযোগিতায় অংশ নিন।
                    </p>
                </div>

                <div className="mt-6">

                    {/* Session unavailable */}
                    {authUnavailable && (
                        <div className="mb-4 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3">

                            <div className="flex items-start gap-2 text-sm text-amber-200">
                                <CircleAlert
                                    size={18}
                                    className="mt-0.5 shrink-0"
                                    aria-hidden="true"
                                />

                                <p>
                                    সার্ভারের সাথে সংযোগ করা যাচ্ছে না। আপনার ইন্টারনেট সংযোগ পরীক্ষা করুন অথবা কিছুক্ষণ পর আবার চেষ্টা করুন।
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleRetrySession}
                                disabled={retryingSession}
                                className="mt-3 text-sm font-semibold text-amber-200 underline-offset-4 hover:underline disabled:opacity-50"
                            >
                                {retryingSession
                                    ? "সংযোগ করা হচ্ছে…"
                                    : "আবার সেশন যাচাই করুন"}
                            </button>
                        </div>
                    )}

                    {/* Authentication error */}
                    {error && (
                        <div
                            role="alert"
                            aria-live="polite"
                            className="mb-4 flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm leading-5 text-red-200"
                        >
                            <CircleAlert size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
                            <div className="flex-1">
                                <span>{error.message}</span>
                                {error.type === "unverified" && (
                                    <Link
                                        href={`/verify-email?email=${encodeURIComponent(form.email)}`}
                                        className="ml-2 font-semibold text-sky-300 underline underline-offset-4 hover:text-sky-200"
                                    >
                                        যাচাইকরণ লিংক নিন
                                    </Link>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Login form */}
                    <form
                        onSubmit={handleSubmit}
                        aria-busy={isBusy}
                        className="space-y-4"
                    >
                        {/* Email */}
                        <div className="space-y-2">
                            <label
                                htmlFor="login-email"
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
                                    id="login-email"
                                    name="email"
                                    type="email"
                                    required
                                    autoComplete="email"
                                    autoCapitalize="none"
                                    autoCorrect="off"
                                    spellCheck={false}
                                    inputMode="email"
                                    placeholder="আপনার ইমেইল লিখুন"
                                    disabled={isBusy}
                                    value={form.email}
                                    onChange={(event) =>
                                        updateField("email", event.target.value)
                                    }
                                    className="field h-[52px] w-full pl-11 pr-4 text-base disabled:cursor-not-allowed disabled:opacity-60"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="space-y-2">

                            <div className="flex items-center justify-between gap-3">
                                <label
                                    htmlFor="login-password"
                                    className="text-sm font-medium text-paper/80"
                                >
                                    পাসওয়ার্ড
                                </label>

                                <Link
                                    href="/forgot-password"
                                    className="text-xs font-medium text-sky-400 underline-offset-4 hover:text-sky-300 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
                                >
                                    পাসওয়ার্ড ভুলে গেছেন?
                                </Link>
                            </div>

                            <div className="relative">
                                <LockKeyhole
                                    size={18}
                                    aria-hidden="true"
                                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-paper/40"
                                />

                                <input
                                    id="login-password"
                                    name="password"
                                    type={showPassword ? "text" : "password"}
                                    required
                                    autoComplete="current-password"
                                    placeholder="আপনার পাসওয়ার্ড লিখুন"
                                    disabled={isBusy}
                                    value={form.password}
                                    onChange={(event) =>
                                        updateField("password", event.target.value)
                                    }
                                    className="field h-[52px] w-full pl-11 pr-12 text-base disabled:cursor-not-allowed disabled:opacity-60"
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword((previous) => !previous)
                                    }
                                    disabled={isBusy}
                                    aria-label={
                                        showPassword
                                            ? "পাসওয়ার্ড লুকান"
                                            : "পাসওয়ার্ড দেখান"
                                    }
                                    aria-pressed={showPassword}
                                    className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg text-paper/55 transition-colors hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-brass-300/60 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {showPassword ? (
                                        <EyeOff size={18} aria-hidden="true" />
                                    ) : (
                                        <Eye size={18} aria-hidden="true" />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={isBusy}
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
                                ? "লগ ইন করা হচ্ছে…"
                                : "লগ ইন"
                            }
                        </button>
                    </form>

                    {/* Divider */}
                    <div className="my-5 flex items-center gap-3 text-xs text-paper/45">
                        <span className="h-px flex-1 bg-white/10" />
                        অথবা
                        <span className="h-px flex-1 bg-white/10" />
                    </div>

                    {/* Google login */}
                    <button
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={isBusy}
                        aria-busy={googleLoading}
                        className="flex h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-[#282828] text-sm font-semibold text-paper transition-colors hover:bg-[#303030] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass-300/60 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {googleLoading ? (
                            <LoaderCircle
                                size={19}
                                aria-hidden="true"
                                className="animate-spin motion-reduce:animate-none"
                            />
                        ) : (
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 48 48"
                                width="20"
                                height="20"
                            >
                                <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
                                <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
                                <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
                                <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
                            </svg>
                        )}

                        {googleLoading
                            ? "গুগলের সাথে সংযোগ করা হচ্ছে…"
                            : "গুগল দিয়ে চালিয়ে যান"
                        }
                    </button>
                </div>

                {/* Registration */}
                <p className="mt-6 pt-6 text-center text-sm text-paper/60">
                    অ্যাকাউন্ট নেই?{" "}

                    <Link
                        className="font-semibold text-sky-400 underline-offset-4 transition-colors hover:text-sky-300 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
                        href="/register"
                    >
                        নতুন অ্যাকাউন্ট খুলুন
                    </Link>
                </p>
            </section>
        </main>
    );
}
