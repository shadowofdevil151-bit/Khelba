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
import GoogleAuthButton from "@/features/auth/components/GoogleAuthButton";
import { preserveAuthRedirect, sanitizeRedirect } from "@/lib/authRedirect";
import AuthShell from "@/features/auth/components/AuthShell";
import InteractiveInput, {
    InteractivePasswordInput,
} from "@/features/auth/components/InteractiveInput";

const DEFAULT_REDIRECT = "/dashboard";

function consumeRedirect() {
    let queryNext = null;
    let storedNext = null;
    try {
        queryNext = new URLSearchParams(window.location.search).get("next");
    } catch { }
    try {
        storedNext = sessionStorage.getItem("auth:next");
        sessionStorage.removeItem("auth:next");
    } catch { }
    return (
        sanitizeRedirect(queryNext) ||
        sanitizeRedirect(storedNext) ||
        DEFAULT_REDIRECT
    );
}

function getLoginError(error) {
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
            message:
                "আপনার ইমেইল এখনো যাচাই করা হয়নি। ইমেইল চেক করুন অথবা নতুন যাচাইকরণ লিংক নিন।",
        };
    }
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
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [retryingSession, setRetryingSession] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const actionLock = useRef(false);
    const redirectStarted = useRef(false);
    const isBusy = loading || googleLoading;

    useEffect(() => {
        const url = new URL(window.location.href);
        const oauthError = url.searchParams.get("error");
        if (!oauthError) return;
        setError("গুগল দিয়ে লগ ইন সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।");
        url.searchParams.delete("error");
        window.history.replaceState(
            window.history.state,
            "",
            `${url.pathname}${url.search}${url.hash}`
        );
    }, []);

    useEffect(() => {
        if (!ready || !user || loading || redirectStarted.current) return;
        redirectStarted.current = true;
        router.replace(consumeRedirect());
    }, [ready, user, loading, router]);

    const updateField = (field, value) => {
        setForm((previous) => ({ ...previous, [field]: value }));
        if (error) setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (actionLock.current || isBusy) return;
        actionLock.current = true;
        setError(null);
        setLoading(true);
        try {
            await login({ email: form.email.trim(), password: form.password });
        } catch (err) {
            setError(getLoginError(err));
        } finally {
            actionLock.current = false;
            setLoading(false);
        }
    };

    const handleGoogleLogin = () => {
        if (actionLock.current || isBusy) return;
        actionLock.current = true;
        setError("");
        setGoogleLoading(true);
        preserveAuthRedirect();
        try {
            googleLogin();
        } catch {
            actionLock.current = false;
            setGoogleLoading(false);
            setError("Google দিয়ে লগ ইন শুরু করা যায়নি। আবার চেষ্টা করুন।");
        }
    };

    const handleRetrySession = async () => {
        if (retryingSession) return;
        setRetryingSession(true);
        try {
            await retryAuth();
        } finally {
            setRetryingSession(false);
        }
    };

    if (!ready || user) {
        return (
            <AuthShell mode="login">
                <div className="flex flex-col items-center gap-4 py-10 text-center">
                    <LoaderCircle
                        size={30}
                        aria-hidden="true"
                        className="animate-spin motion-reduce:animate-none text-cyan-300"
                    />
                    <p className="text-sm text-zinc-400">
                        {user ? "আপনাকে নিয়ে যাওয়া হচ্ছে…" : "আপনার সেশন যাচাই করা হচ্ছে…"}
                    </p>
                </div>
            </AuthShell>
        );
    }

    return (
        <AuthShell mode="login">
            {/* ═══ NEW HEADING ═══ */}
            <div className="mb-6">
                {/* Eyebrow with pulsing dot */}
                <div className="mb-3 flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75 motion-reduce:animate-none" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-500" />
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-cyan-300/80">
                        Live now
                    </span>
                </div>

                {/* 2-line heading */}
                <h1 className="text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
                    তোমার যুদ্ধ
                    <span
                        aria-hidden="true"
                        className="mt-1.5 block h-[2px] w-16 bg-gradient-to-r from-cyan-400 via-cyan-300 to-transparent auth-heading-line"
                    />
                </h1>
                <p className="mt-2 bg-gradient-to-r from-cyan-200 via-white to-white/70 bg-clip-text text-3xl font-black leading-tight tracking-tight text-transparent sm:text-4xl">
                    আবার শুরু হোক।
                </p>
            </div>

            {/* Session unavailable */}
            {authUnavailable && (
                <div className="mb-4 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3">
                    <div className="flex items-start gap-2 text-sm text-amber-200">
                        <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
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
                        {retryingSession ? "সংযোগ করা হচ্ছে…" : "আবার সেশন যাচাই করুন"}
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
            <form onSubmit={handleSubmit} aria-busy={isBusy} className="space-y-4">
                {/* Email */}
                <div className="space-y-2">
                    <label htmlFor="login-email" className="block text-sm font-medium text-zinc-300">
                        ইমেইল ঠিকানা
                    </label>
                    <div className="relative">
                        <Mail
                            size={18}
                            aria-hidden="true"
                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                        />
                        <InteractiveInput
                            id="login-email"
                            name="email"
                            type="email"
                            required
                            autoComplete="email"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            inputMode="email"
                            placeholder="tomar@email.com"
                            disabled={isBusy}
                            value={form.email}
                            onChange={(event) => updateField("email", event.target.value)}
                        />
                    </div>
                </div>

                {/* Password */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                        <label htmlFor="login-password" className="text-sm font-medium text-zinc-300">
                            পাসওয়ার্ড
                        </label>
                        <Link
                            href="/forgot-password"
                            className="text-xs font-medium text-cyan-400 underline-offset-4 hover:text-cyan-300 hover:underline"
                        >
                            ভুলে গেছো?
                        </Link>
                    </div>
                    <div className="relative">
                        <LockKeyhole
                            size={18}
                            aria-hidden="true"
                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
                        />
                        <InteractivePasswordInput
                            id="login-password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            required
                            autoComplete="current-password"
                            placeholder="••••••••"
                            disabled={isBusy}
                            value={form.password}
                            onChange={(event) => updateField("password", event.target.value)}
                        />
                        {/* ✅ FIXED: Eye icon position */}
                        <button
                            type="button"
                            onClick={() => setShowPassword((previous) => !previous)}
                            disabled={isBusy}
                            aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"}
                            aria-pressed={showPassword}
                            className="absolute right-3 top-1/2 grid h-[52px] w-10 -translate-y-1/2 place-items-center rounded-lg text-zinc-500 transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                        </button>
                    </div>
                </div>

                {/* Submit */}
                <button
                    type="submit"
                    disabled={isBusy}
                    className="relative flex h-[52px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 text-base font-semibold text-white shadow-[0_8px_24px_rgba(34,211,238,0.25)] transition-all hover:shadow-[0_8px_32px_rgba(34,211,238,0.4)] hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {loading && (
                        <LoaderCircle size={18} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                    )}
                    {loading ? "প্রবেশ করা হচ্ছে…" : "প্রবেশ করো"}
                </button>
            </form>

            {/* Divider */}
            <div className="my-5 flex items-center gap-3 text-xs text-zinc-500">
                <span className="h-px flex-1 bg-white/10" />
                অথবা
                <span className="h-px flex-1 bg-white/10" />
            </div>

            {/* Google login */}
            <GoogleAuthButton onClick={handleGoogleLogin} busy={googleLoading} disabled={isBusy} />

            {/* Registration */}
            <p className="mt-6 text-center text-sm text-zinc-400">
                Khelba-তে নতুন?{" "}
                <Link
                    className="font-semibold text-cyan-400 underline-offset-4 transition-colors hover:text-cyan-300 hover:underline"
                    href="/register"
                >
                    অ্যাকাউন্ট খোলো
                </Link>
            </p>

            {/* Heading underline animation */}
            <style>{`
        @keyframes authHeadingLineGrow {
          from { width: 0; opacity: 0; }
          to { width: 4rem; opacity: 1; }
        }
        .auth-heading-line {
          animation: authHeadingLineGrow 700ms cubic-bezier(0.22, 1, 0.36, 1) 200ms both;
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-heading-line { animation: none; width: 4rem; opacity: 1; }
        }
      `}</style>
        </AuthShell>
    );
}