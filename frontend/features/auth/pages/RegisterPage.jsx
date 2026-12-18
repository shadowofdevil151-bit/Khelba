"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { api } from "@/lib/api";
import { educationYearForClass } from "@/lib/education";
import { useAuth } from "@/hooks/useAuth";
import GoogleAuthButton from "@/features/auth/components/GoogleAuthButton";
import { preserveAuthRedirect } from "@/lib/authRedirect";
import AuthShell from "@/features/auth/components/AuthShell";
import InteractiveInput, {
    InteractivePasswordInput,
} from "@/features/auth/components/InteractiveInput";
import PasswordChargeMeter from "@/features/auth/components/PasswordChargeMeter";
import {
    LevelChips,
    ClassChips,
    StreamChips,
} from "@/features/auth/components/SnapChips";

export default function RegisterPage() {
    const router = useRouter();
    const { googleLogin } = useAuth();
    const [form, setForm] = useState({
        username: "",
        email: "",
        password: "",
        education_level: "",
        education_stream: "",
        class_level: "",
    });
    const [avatar, setAvatar] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const googleActionLock = useRef(false);

    const submit = async (e) => {
        e.preventDefault();
        const education_year = educationYearForClass(form.education_level, form.class_level);
        if (!education_year) {
            setError("শিক্ষার স্তর ও শ্রেণি নির্বাচন করুন।");
            return;
        }
        setLoading(true);
        setError("");
        try {
            const data = new FormData();
            Object.entries(form)
                .filter(([key]) => key !== "class_level")
                .forEach(([key, value]) => data.append(key, value));
            data.set("education_year", String(education_year));
            if (avatar) data.append("avatar", avatar);
            await api("/auth/register", { method: "POST", body: data });
            preserveAuthRedirect();
            router.replace("/verify-email");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleRegister = () => {
        if (googleActionLock.current || loading || googleLoading) return;
        googleActionLock.current = true;
        setGoogleLoading(true);
        setError("");
        preserveAuthRedirect();
        try {
            googleLogin();
        } catch {
            googleActionLock.current = false;
            setGoogleLoading(false);
            setError("Google দিয়ে অ্যাকাউন্ট খোলা শুরু করা যায়নি। আবার চেষ্টা করো।");
        }
    };

    return (
        <AuthShell mode="signup">
            {/* ═══ NEW HEADING ═══ */}
            <div className="mb-6">
                {/* Eyebrow with diamond */}
                <div className="mb-3 flex items-center gap-2">
                    <span className="text-violet-400" aria-hidden="true">◆</span>
                    <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-violet-300/80">
                        New challenger
                    </span>
                </div>

                {/* 2-line heading */}
                <h1 className="text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
                    SSC/HSC প্রস্তুতি
                    <span
                        aria-hidden="true"
                        className="mt-1.5 block h-[2px] w-16 bg-gradient-to-r from-violet-400 via-fuchsia-300 to-transparent auth-heading-line"
                    />
                </h1>
                <p className="mt-2 bg-gradient-to-r from-violet-200 via-fuchsia-200 to-white/70 bg-clip-text text-3xl font-black leading-tight tracking-tight text-transparent sm:text-4xl">
                    এখন অন্যরকম।
                </p>
            </div>

            {error && (
                <div className="mb-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">
                    {error}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                {/* Username */}
                <div className="relative">
                    <User
                        aria-hidden="true"
                        size={18}
                        className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-zinc-500"
                    />
                    <InteractiveInput
                        placeholder="ইউজারনেম"
                        aria-label="ইউজারনেম"
                        required
                        minLength={3}
                        value={form.username}
                        onChange={(e) => setForm({ ...form, username: e.target.value })}
                    />
                </div>

                {/* Email */}
                <div className="relative">
                    <Mail
                        aria-hidden="true"
                        size={18}
                        className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-zinc-500"
                    />
                    <InteractiveInput
                        type="email"
                        placeholder="ইমেইল ঠিকানা"
                        aria-label="ইমেইল ঠিকানা"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                </div>

                {/* Password + Charge Meter */}
                <div className="relative">
                    <Lock
                        aria-hidden="true"
                        size={18}
                        className="pointer-events-none absolute left-4 top-[26px] z-10 -translate-y-1/2 text-zinc-500"
                    />
                    <InteractivePasswordInput
                        type={showPassword ? "text" : "password"}
                        placeholder="পাসওয়ার্ড"
                        aria-label="পাসওয়ার্ড"
                        required
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                    {/* ✅ FIXED: Eye icon position */}
                    <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"}
                        className="absolute right-3 top-[26px] -translate-y-1/2 grid h-[52px] w-10 place-items-center rounded-lg text-zinc-500 transition-colors hover:text-white"
                    >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                    <PasswordChargeMeter password={form.password} />
                </div>

                {/* Education chips */}
                <div className="space-y-3 rounded-xl border border-white/5 bg-white/[.02] p-3">
                    <LevelChips
                        value={form.education_level}
                        onChange={(v) => setForm({ ...form, education_level: v, class_level: "" })}
                    />
                    {form.education_level && (
                        <ClassChips
                            level={form.education_level}
                            value={form.class_level}
                            onChange={(v) => setForm({ ...form, class_level: v })}
                        />
                    )}
                    <StreamChips
                        value={form.education_stream}
                        onChange={(v) => setForm({ ...form, education_stream: v })}
                    />
                </div>

                {/* Avatar */}
                <label className="block">
                    <span className="mb-1.5 block text-xs font-medium text-zinc-400">প্রোফাইল ছবি</span>
                    <input
                        className="field w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-violet-500/10 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-violet-300 hover:file:bg-violet-500/20"
                        type="file"
                        accept="image/*"
                        required
                        onChange={(e) => setAvatar(e.target.files?.[0])}
                    />
                </label>

                {/* Submit */}
                <button
                    className="relative flex h-[52px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 text-base font-semibold text-white shadow-[0_8px_24px_rgba(167,139,250,0.25)] transition-all hover:shadow-[0_8px_32px_rgba(167,139,250,0.4)] hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={loading || googleLoading}
                >
                    {loading ? "অ্যাকাউন্ট তৈরি হচ্ছে…" : "যাত্রা শুরু করো"}
                </button>
            </form>

            {/* Divider */}
            <div className="my-5 flex items-center gap-3 text-xs text-zinc-500">
                <span className="h-px flex-1 bg-white/10" />
                অথবা
                <span className="h-px flex-1 bg-white/10" />
            </div>

            <GoogleAuthButton
                onClick={handleGoogleRegister}
                busy={googleLoading}
                disabled={loading || googleLoading}
                label="Google দিয়ে চালিয়ে যাও"
                loadingLabel="গুগলের সাথে সংযোগ করা হচ্ছে…"
            />

            <p className="mt-6 text-center text-sm text-zinc-400">
                আগেই Khelba-তে আছো?{" "}
                <Link className="font-semibold text-violet-400 underline-offset-4 hover:underline" href="/login">
                    লগ ইন করো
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