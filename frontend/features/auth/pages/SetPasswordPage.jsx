"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { api, tokenStore } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { classOptionsForLevel, educationLevels, educationStreams, educationYearForClass } from "@/lib/education";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";

export default function SetPasswordPage() {
    const router = useRouter();
    const [token, setToken] = useState(null);
    const [email, setEmail] = useState(null);
    const { setUser, retryAuth } = useAuth(); // ✅ Added retryAuth

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [education, setEducation] = useState({
        education_level: "",
        education_stream: "",
        class_level: ""
    });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [tokenReady, setTokenReady] = useState(false);
    const initialized = useRef(false);

    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;

        const hashParams = new URLSearchParams(window.location.hash.slice(1));
        const extractedToken = hashParams.get("token");
        const extractedEmail = hashParams.get("email");

        setToken(extractedToken);
        setEmail(extractedEmail);

        // ✅ FIX: If token is missing (stripped by PWA/OS), try restoring session
        if (!extractedToken) {
            retryAuth()
                .then(() => {
                    // Session restored successfully, no need to set password
                    router.replace("/dashboard");
                })
                .catch(() => {
                    // Only show error if session restoration actually fails
                    setError("পাসওয়ার্ড সেটআপ টোকেন পাওয়া যায়নি।");
                });
        }

        setTokenReady(true);
        window.history.replaceState(
            {},
            document.title,
            window.location.pathname + window.location.search
        );
    }, [router, retryAuth]);

    const submit = async (event) => {
        event.preventDefault();
        setError("");

        if (!token) {
            setError("পাসওয়ার্ড সেটআপ লিংকটি বৈধ নয়। আবার Google দিয়ে লগ ইন করুন।");
            return;
        }

        if (password.trim().length < 4 || password.trim().length > 100) {
            setError("পাসওয়ার্ড ৪ থেকে ১০০ অক্ষরের মধ্যে হতে হবে।");
            return;
        }

        if (password !== confirmPassword) {
            setError("দুটি পাসওয়ার্ড মিলছে না।");
            return;
        }

        const education_year = educationYearForClass(education.education_level, education.class_level);
        if (!education_year || !education.education_stream) {
            setError("শিক্ষার স্তর, শ্রেণি ও বিভাগ নির্বাচন করুন।");
            return;
        }

        setLoading(true);
        try {
            const body = await api("/auth/set-password", {
                method: "POST",
                body: JSON.stringify({
                    token,
                    password,
                    education_level: education.education_level,
                    education_year,
                    education_stream: education.education_stream
                })
            });

            const accessToken = body.data?.accessToken;
            const userProfile = body.data?.userProfile;

            if (!accessToken || !userProfile) {
                throw new Error("পাসওয়ার্ড সেট হয়েছে, তবে লগইন সেশন তৈরি করা যায়নি। আবার লগ ইন করুন।");
            }

            tokenStore.set(accessToken);
            setUser({ ...userProfile, _id: userProfile._id || userProfile.id });
            setSuccess(true);
            window.setTimeout(() => router.replace("/dashboard"), 900);
        } catch (requestError) {
            setError(requestError.message || "পাসওয়ার্ড সেট করা যায়নি।");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="relative grid min-h-[100dvh] place-items-center overflow-hidden bg-[#202020] px-5 py-10">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(68,104,195,0.18),transparent_65%)]" />
            <section className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#2a2a2a] p-6 shadow-2xl sm:p-8">
                <div className="mb-7 flex items-center gap-2.5">
                    <span className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-2xl shadow-lg shadow-lime-300/10">
                        <Image src="/logo.webp" alt="" aria-hidden="true" width={780} height={756} sizes="80px" className="absolute left-1/2 top-1/2 h-[180%] w-[180%] max-w-none -translate-x-1/2 -translate-y-1/2 object-cover" />
                    </span>
                    <span className="text-lg font-semibold tracking-wide text-white">Khelba</span>
                </div>

                {success ? (
                    <div className="py-5 text-center">
                        <CheckCircle2 aria-hidden="true" className="mx-auto text-emerald-400" size={48} />
                        <h1 className="mt-5 text-2xl font-bold text-paper">পাসওয়ার্ড সেট হয়েছে</h1>
                        <p className="mt-3 text-sm leading-6 text-paper/65">আপনার অ্যাকাউন্ট প্রস্তুত। ড্যাশবোর্ডে নিয়ে যাওয়া হচ্ছে…</p>
                    </div>
                ) : (
                    <>
                        <div className="eyebrow mb-3">অ্যাকাউন্ট সুরক্ষিত করুন</div>
                        <h1 className="text-[28px] font-bold leading-tight text-paper sm:text-3xl">একটি পাসওয়ার্ড সেট করুন</h1>
                        <p className="mt-2 text-sm leading-6 text-paper/60">
                            Google দিয়ে চালিয়ে যেতে একটি পাসওয়ার্ড তৈরি করুন।
                        </p>

                        {email && (
                            <div className="mt-5 flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-sm text-paper/70">
                                <Mail aria-hidden="true" size={16} className="shrink-0 text-paper/40" />
                                <span className="truncate">{email}</span>
                            </div>
                        )}

                        {error && (
                            <div role="alert" className="mt-5 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm leading-5 text-red-200">
                                {error}
                            </div>
                        )}

                        <form onSubmit={submit} className="mt-6 space-y-3">
                            <label className="relative block">
                                <LockKeyhole aria-hidden="true" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-paper/40" />
                                <input
                                    className="field w-full"
                                    style={{ paddingLeft: "44px", paddingRight: "48px", height: "52px", fontSize: "16px" }}
                                    type={showPassword ? "text" : "password"}
                                    autoComplete="new-password"
                                    placeholder="নতুন পাসওয়ার্ড"
                                    aria-label="নতুন পাসওয়ার্ড"
                                    minLength={4}
                                    maxLength={100}
                                    required
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((visible) => !visible)}
                                    aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"}
                                    className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg text-paper/55 transition-colors hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass-300/60"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </label>

                            <label className="relative block">
                                <ShieldCheck aria-hidden="true" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-paper/40" />
                                <input
                                    className="field w-full"
                                    style={{ paddingLeft: "44px", height: "52px", fontSize: "16px" }}
                                    type={showPassword ? "text" : "password"}
                                    autoComplete="new-password"
                                    placeholder="পাসওয়ার্ড নিশ্চিত করুন"
                                    aria-label="পাসওয়ার্ড নিশ্চিত করুন"
                                    minLength={4}
                                    maxLength={100}
                                    required
                                    value={confirmPassword}
                                    onChange={(event) => setConfirmPassword(event.target.value)}
                                />
                            </label>

                            <label className="block text-sm text-paper/60">
                                শিক্ষার স্তর
                                <select className="field mt-2 w-full" required value={education.education_level} onChange={(event) => setEducation((current) => ({ ...current, education_level: event.target.value, class_level: "" }))}>
                                    <option value="">স্তর নির্বাচন করুন</option>
                                    {educationLevels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
                                </select>
                            </label>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <label className="block text-sm text-paper/60">
                                    শ্রেণি
                                    <select className="field mt-2 w-full" required disabled={!education.education_level} value={education.class_level} onChange={(event) => setEducation((current) => ({ ...current, class_level: event.target.value }))}>
                                        <option value="">শ্রেণি নির্বাচন করুন</option>
                                        {classOptionsForLevel(education.education_level).map((classOption) => <option key={classOption.value} value={classOption.value}>{formatBanglaNumber(Number(classOption.value))}</option>)}
                                    </select>
                                </label>
                                <label className="block text-sm text-paper/60">
                                    শিক্ষা বিভাগ
                                    <select className="field mt-2 w-full" required value={education.education_stream} onChange={(event) => setEducation((current) => ({ ...current, education_stream: event.target.value }))}>
                                        <option value="">বিভাগ নির্বাচন করুন</option>
                                        {educationStreams.map((stream) => <option key={stream.value} value={stream.value}>{stream.label}</option>)}
                                    </select>
                                </label>
                            </div>

                            <p className="px-1 text-xs text-paper/45">পাসওয়ার্ড ৪–১০০ অক্ষরের হতে হবে।</p>
                            <button className="primary w-full" disabled={loading} style={{ height: "52px", fontSize: "16px" }}>
                                {loading ? "পাসওয়ার্ড সেট হচ্ছে…" : "পাসওয়ার্ড সেট করুন"}
                            </button>
                        </form>

                        <p className="mt-6 text-center text-sm text-paper/60">
                            লিংকের মেয়াদ শেষ?{" "}
                            <Link className="font-semibold text-sky-400 underline-offset-4 hover:underline" href="/login">
                                আবার লগ ইন করুন
                            </Link>
                        </p>
                    </>
                )}
            </section>
        </main>
    );
}