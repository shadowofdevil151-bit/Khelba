"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { api } from "@/lib/api";
import { classOptionsForLevel, educationStreams, educationYearForClass, educationLevels } from "@/lib/education";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { useAuth } from "@/hooks/useAuth";
import GoogleAuthButton from "@/features/auth/components/GoogleAuthButton";
import { preserveAuthRedirect } from "@/lib/authRedirect";

export default function RegisterPage() {
    const router = useRouter();
    const { googleLogin } = useAuth();
    const [form, setForm] = useState({
        username: "",
        email: "",
        password: "",
        education_level: "",
        education_stream: "",
        class_level: ""
    });
    const [avatar, setAvatar] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const googleActionLock = useRef(false);

    const submit = async e => {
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
        <main className="relative flex min-h-[100dvh] flex-col bg-[#202020] px-5 pb-8 pt-8 sm:grid sm:min-h-screen sm:place-items-center sm:bg-transparent sm:px-4 sm:py-10">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(68,104,195,0.16),transparent_65%)] sm:hidden" />
            <div className="relative flex w-full flex-1 flex-col justify-between sm:mx-auto sm:max-w-md sm:flex-none sm:rounded-2xl sm:border sm:border-white/10 sm:bg-[#2a2a2a] sm:p-8 sm:shadow-md">
                <div>
                    <div className="mb-6 flex items-center gap-2.5">
                        <span className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-2xl shadow-lg shadow-lime-300/10">
                            <Image src="/logo.webp" alt="" aria-hidden="true" width={780} height={756} sizes="80px" className="absolute left-1/2 top-1/2 h-[180%] w-[180%] max-w-none -translate-x-1/2 -translate-y-1/2 object-cover"/>
                        </span>
                        <span className="text-lg font-semibold tracking-wide text-white">Khelba</span>
                    </div>
                    <div className="eyebrow mb-3">চলো, শুরু করি</div>
                    <h1 className="text-[28px] font-bold leading-[1.25] text-paper sm:font-serif sm:text-4xl">Khelba-তে তোমার নতুন শুরু!</h1>
                    <p className="mt-2 text-sm text-paper/60 sm:text-base">পড়া, অনুশীলন আর বন্ধুদের সঙ্গে ব্যাটল—সব এক জায়গায়।</p>
                </div>

                {error && <div className="mt-4 mb-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{error}</div>}

                <form onSubmit={submit} className="mt-6 space-y-3">
                    <div className="relative">
                        <User aria-hidden="true" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-paper/40" />
                        <input
                            className="field w-full"
                            style={{ paddingLeft: "44px", height: "52px", fontSize: "16px" }}
                            placeholder="ইউজারনেম"
                            aria-label="ইউজারনেম"
                            required
                            minLength={3}
                            value={form.username}
                            onChange={e => setForm({ ...form, username: e.target.value })}
                        />
                    </div>
                    <div className="relative">
                        <Mail aria-hidden="true" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-paper/40" />
                        <input
                            className="field w-full"
                            style={{ paddingLeft: "44px", height: "52px", fontSize: "16px" }}
                            type="email"
                            placeholder="ইমেইল ঠিকানা"
                            aria-label="ইমেইল ঠিকানা"
                            required
                            value={form.email}
                            onChange={e => setForm({ ...form, email: e.target.value })}
                        />
                    </div>
                    <div className="relative">
                        <Lock aria-hidden="true" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-paper/40" />
                        <input
                            className="field w-full"
                            style={{ paddingLeft: "44px", paddingRight: "48px", height: "52px", fontSize: "16px" }}
                            type={showPassword ? "text" : "password"}
                            placeholder="পাসওয়ার্ড"
                            aria-label="পাসওয়ার্ড"
                            required
                            value={form.password}
                            onChange={e => setForm({ ...form, password: e.target.value })}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(v => !v)}
                            aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"}
                            className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg text-paper/55 transition-colors hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-brass-300/60"
                        >
                            {showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}
                        </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-sm text-paper/60">
                            শিক্ষার স্তর
                            <select className="field mt-2 w-full" required value={form.education_level} onChange={(event) => setForm((current) => ({ ...current, education_level: event.target.value, class_level: "" }))}>
                                <option value="">স্তর নির্বাচন করুন</option>
                                {educationLevels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
                            </select>
                        </label>
                        <label className="block text-sm text-paper/60">
                            শ্রেণি
                            <select className="field mt-2 w-full" required disabled={!form.education_level} value={form.class_level} onChange={(event) => setForm((current) => ({ ...current, class_level: event.target.value }))}>
                                <option value="">শ্রেণি নির্বাচন করুন</option>
                                {classOptionsForLevel(form.education_level).map((classOption) => <option key={classOption.value} value={classOption.value}>{formatBanglaNumber(Number(classOption.value))}</option>)}
                            </select>
                        </label>
                    </div>
                    <label className="block text-sm text-paper/60">
                        শিক্ষা বিভাগ
                        <select className="field mt-2 w-full" required value={form.education_stream} onChange={(event) => setForm((current) => ({ ...current, education_stream: event.target.value }))}>
                            <option value="">বিভাগ নির্বাচন করুন</option>
                            {educationStreams.map((stream) => <option key={stream.value} value={stream.value}>{stream.label}</option>)}
                        </select>
                    </label>
                    <label className="block text-sm text-paper/60">
                        প্রোফাইল ছবি
                        <input className="field mt-2 w-full text-sm" type="file" accept="image/*" required onChange={e => setAvatar(e.target.files?.[0])} />
                    </label>
                    <button className="primary w-full" disabled={loading || googleLoading} style={{ height: "52px", fontSize: "16px" }}>
                        {loading ? "অ্যাকাউন্ট তৈরি হচ্ছে…" : "অ্যাকাউন্ট তৈরি করুন"}
                    </button>
                </form>

                <div className="my-5 flex items-center gap-3 text-xs text-paper/45">
                    <span className="h-px flex-1 bg-white/10"/>
                    অথবা
                    <span className="h-px flex-1 bg-white/10"/>
                </div>
                <GoogleAuthButton
                    onClick={handleGoogleRegister}
                    busy={googleLoading}
                    disabled={loading || googleLoading}
                    label="Google দিয়ে চালিয়ে যান"
                    loadingLabel="গুগলের সাথে সংযোগ করা হচ্ছে…"
                />

                <p className="mt-6 pt-6 text-center text-sm text-paper/60">
                    আগেই Khelba-তে আছো? <Link className="font-semibold text-sky-400 underline-offset-4 hover:underline" href="/login">লগ ইন করো</Link>
                </p>
            </div>
        </main>
    );
}