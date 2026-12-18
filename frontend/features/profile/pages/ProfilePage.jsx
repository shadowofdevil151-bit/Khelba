// features/profile/pages/ProfilePage.jsx
"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, BookOpen, Camera, Check, GraduationCap, KeyRound, LogOut, LockKeyhole, Mail, Pencil, Trophy, Upload, UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import LoadingState from "@/components/LoadingState";
import { useAuth } from "@/hooks/useAuth";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { classForEducationYear, classOptionsForLevel, educationLevelLabel, educationYearForClass, educationLevels, educationStreams } from "@/lib/education";
import { academySubjectsForLevel as mcqSubjectsForLevel } from "@/lib/mcqData";
import { academySubjectsForLevel as cqSubjectsForLevel } from "@/lib/cqData";
import BadgeAura from "@/components/BadgeAura";
import { getBadgePortraitUrl, getPlayerBadgeInfo } from "@/features/badges/aura/auraTypes";
import AuraSettingsToggle from "@/features/badges/aura/AuraSettingsToggle";
import { useAnalytics } from "@/contexts/AnalyticsProvider";
import AcademicLevelIcon from "@/features/academic/components/AcademicLevelIcon";
import { cache } from "@/lib/cache";


const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const DEFAULT_FORM = {
    username: "",
    bio: "",
    education_stream: "SCIENCE",
    education_level: "HSC",
    institution: "",
    class_level: "11",
    avatarDisplay: "profile"
};

const STREAMS = {
    SCIENCE: { label: "বিজ্ঞান", accent: "from-cyan-500/80 via-sky-500/50 to-indigo-500/80", pill: "border-cyan-300/25 bg-cyan-300/10 text-cyan-200" },
    ARTS: { label: "মানবিক", accent: "from-rose-500/80 via-pink-500/50 to-violet-500/80", pill: "border-rose-300/25 bg-rose-300/10 text-rose-200" },
    COMMERCE: { label: "ব্যবসায় শিক্ষা", accent: "from-amber-500/80 via-orange-500/50 to-yellow-500/80", pill: "border-amber-300/25 bg-amber-300/10 text-amber-200" }
};

function formFromUser(account) {
    const profile = account?.profile || {};
    return {
        username: account?.username || "",
        bio: profile.bio || "",
        education_stream: profile.education_stream || "SCIENCE",
        education_level: profile.education_level || "HSC",
        institution: profile.institution || "",
        class_level: classForEducationYear(profile.education_level || "HSC", profile.education_year || 1),
        avatarDisplay: account?.avatarDisplay === "badge" ? "badge" : "profile"
    };
}

function Avatar({ user, preview, onPick, uploading, editing }) {
    const name = user?.username || "শিক্ষার্থী";
    const source = preview || getBadgePortraitUrl(user) || user?.avatar?.url;
    const badgeInfo = getPlayerBadgeInfo(user);
    const isBadge = badgeInfo.badge && badgeInfo.auraEnabled;
    return (
        <div className="relative h-24 w-24 shrink-0">
            <BadgeAura {...badgeInfo} size="lg" variant="figure" className="h-24 w-24">
                <div className={`grid h-24 w-24 place-items-center rounded-full text-3xl font-bold text-white ${isBadge ? "bg-transparent" : "overflow-hidden border border-white/10 bg-gradient-to-br from-sky-400 via-indigo-500 to-violet-500"}`}>
                    {source ? <img src={source} alt="প্রোফাইল ছবি" className={`h-full w-full ${isBadge ? "scale-[1.6] object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]" : "object-cover"}`} /> : name.slice(0, 1).toUpperCase()}
                </div>
            </BadgeAura>
            {editing && (
                <button type="button" onClick={onPick} disabled={uploading} className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full border-4 border-[#111318] bg-sky-500 text-white shadow-lg transition hover:bg-sky-400 disabled:cursor-wait disabled:opacity-70 before:absolute before:-inset-2 before:rounded-full before:content-['']" aria-label="প্রোফাইল ছবি বদলান">
                    {uploading ? <Upload size={15} className="animate-pulse motion-reduce:animate-none" /> : <Camera size={15} />}
                </button>
            )}
        </div>
    );
}

function AvatarDisplaySelector({ user, value, onChange, mobile = false }) {
    if (!getPlayerBadgeInfo(user).badge) return null;
    return (
        <label className="block text-sm text-zinc-400">
            <span className={mobile ? sheetLabel : ""}>অ্যাভাটারে কী দেখাবে</span>
            <select
                className={mobile ? `${sheetInput} mt-2` : "field mt-2"}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            >
                <option value="profile">আমার প্রোফাইল ছবি</option>
                <option value="badge">আমার ব্যাজের SVG</option>
            </select>
            <span className="mt-1 block text-xs text-zinc-500">এই পছন্দটি আপনার সব দৃশ্যমান প্রোফাইল ছবিতে প্রযোজ্য হবে।</span>
        </label>
    );
}

const ANALYTICS_ACCENTS = {
    sky: { panel: "from-sky-500/[.12] via-[#191c23] to-[#191c23]", glow: "bg-sky-400/[.16]", icon: "border-sky-300/25 bg-sky-300/10 text-sky-200", metric: "border-sky-300/10 bg-sky-200/[.045]", label: "text-sky-100/65", ring: "#38bdf8", bar: "from-sky-300 via-cyan-400 to-blue-500" },
    violet: { panel: "from-violet-500/[.13] via-[#191c23] to-[#191c23]", glow: "bg-violet-400/[.17]", icon: "border-violet-300/25 bg-violet-300/10 text-violet-200", metric: "border-violet-300/10 bg-violet-200/[.045]", label: "text-violet-100/65", ring: "#a78bfa", bar: "from-violet-300 via-fuchsia-400 to-indigo-500" },
    amber: { panel: "from-amber-500/[.13] via-[#191c23] to-[#191c23]", glow: "bg-amber-400/[.16]", icon: "border-amber-300/25 bg-amber-300/10 text-amber-200", metric: "border-amber-300/10 bg-amber-200/[.045]", label: "text-amber-100/65", ring: "#fbbf24", bar: "from-amber-300 via-orange-400 to-rose-500" }
};

function ProgressBar({ value, accent = "sky" }) {
    const progress = Math.max(0, Math.min(100, Number(value) || 0));
    return (
        <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <div className={`h-full rounded-full bg-gradient-to-r ${ANALYTICS_ACCENTS[accent].bar} transition-[width] duration-700 motion-reduce:transition-none`} style={{ width: `${progress}%` }} />
        </div>
    );
}

function ProgressRing({ value, accent = "sky", label }) {
    const progress = Math.max(0, Math.min(100, Number(value) || 0));
    const color = ANALYTICS_ACCENTS[accent].ring;
    return (
        <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} className="grid h-[5.25rem] w-[5.25rem] shrink-0 place-items-center rounded-full p-[5px] shadow-[0_0_26px_rgba(255,255,255,.06)]" style={{ background: `conic-gradient(${color} ${progress}%, rgba(255,255,255,.09) 0)` }}>
            <div className="grid h-full w-full place-items-center rounded-full border border-white/[.06] bg-[#171920]">
                <span className="bangla-digits text-base font-extrabold text-white">{formatBanglaNumber(Math.round(progress))} <span className="text-[10px] text-zinc-400">%</span></span>
            </div>
        </div>
    );
}

function AnalyticsPanel({ icon: Icon, title, caption, progress, progressLabel = "অগ্রগতি", children, accent = "sky" }) {
    const palette = ANALYTICS_ACCENTS[accent];
    return (
        <section className={`group relative isolate flex min-w-0 flex-col overflow-hidden rounded-3xl border border-white/[.09] bg-gradient-to-br ${palette.panel} p-4 shadow-[0_18px_42px_rgba(0,0,0,.24)] sm:p-5`}>
            <div aria-hidden="true" className={`pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-3xl ${palette.glow}`} />
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            <div className="relative flex min-w-0 items-center gap-3">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl border shadow-inner ${palette.icon}`}><Icon size={20} /></span>
                <div className="min-w-0"><h3 className="font-bold text-white">{title}</h3><p className="mt-0.5 text-xs text-zinc-400">{caption}</p></div>
            </div>
            <div className="relative mt-5 flex-1">{children}</div>
            <div className="relative mt-5 border-t border-white/[.07] pt-4">
                <div className={`mb-2 flex justify-between gap-3 text-xs ${palette.label}`}><span>{progressLabel}</span><span className="bangla-digits shrink-0 font-bold text-white">{formatBanglaNumber(Math.round(progress || 0))}%</span></div>
                <ProgressBar value={progress} accent={accent} />
            </div>
        </section>
    );
}

function AnalyticsMetric({ label, value, detail, accent = "sky" }) {
    const palette = ANALYTICS_ACCENTS[accent];
    return (
        <div className={`relative min-w-0 overflow-hidden rounded-2xl border p-3 ${palette.metric}`}>
            <div className={`truncate text-[11px] font-medium ${palette.label}`}>{label}</div>
            <div className="bangla-digits mt-1 break-words text-lg font-extrabold leading-tight text-white">{value}</div>
            {detail && <div className="mt-1 break-words text-[10px] leading-4 text-zinc-400">{detail}</div>}
        </div>
    );
}

const sheetInput = "h-12 w-full rounded-xl border border-white/10 bg-[#26262a] px-3.5 text-base text-white placeholder:text-zinc-500 focus:border-sky-500/60 focus:outline-none";
const sheetLabel = "block text-sm text-zinc-400 mb-1.5";

export default function ProfilePage() {
    const router = useRouter();
    const { user, setUser, logout } = useAuth();

    // ✅ GUEST GUARD: Short-circuit immediately to prevent 401 spam
    if (!user) {
        return (
            <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-6 px-4 text-center">
                <div className="grid h-16 w-16 place-items-center rounded-2xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
                    <LockKeyhole size={28} />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-white">প্রোফাইল লক করা আছে</h1>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                        আপনার ব্যক্তিগত তথ্য এবং অগ্রগতি দেখতে লগ ইন করুন।
                    </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                    <Link
                        href="/login?next=/profile"
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4468c3] px-6 text-sm font-semibold text-white transition hover:bg-[#5579d1]"
                    >
                        লগ ইন করুন
                    </Link>
                    <Link
                        href="/register"
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.04] px-6 text-sm font-semibold text-zinc-200 transition hover:bg-white/[.08]"
                    >
                        সাইন আপ করুন
                    </Link>
                </div>
            </div>
        );
    }
    const { getAcademicSummary } = useAnalytics();
    const [form, setForm] = useState(DEFAULT_FORM);
    const [stats, setStats] = useState(null);
    const [activeSection, setActiveSection] = useState("analytics");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [changingPassword, setChangingPassword] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [editing, setEditing] = useState(false);
    const [sheetVisible, setSheetVisible] = useState(false);
    const [preview, setPreview] = useState("");
    const [error, setError] = useState("");
    const [canRetryLoad, setCanRetryLoad] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const [success, setSuccess] = useState("");
    const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
    const inputRef = useRef(null);
    const previewUrlRef = useRef("");
    const sheetFormRef = useRef(null);

    const load = async () => {
        setLoading(true);
        setError("");
        setCanRetryLoad(false);
        const level = user?.profile?.education_level || "HSC";
        const stream = user?.profile?.education_stream || "SCIENCE";
        const subjects = [...mcqSubjectsForLevel(level, stream), ...cqSubjectsForLevel(level, stream)];
        const codes = [...new Set(subjects.flatMap((subject) => (subject.papers || []).map((paper) => paper.code)))];
        const subjectCodesQuery = codes.join(",");

        const [profileResult, reportResult] = await Promise.allSettled([
            api("/users/me"),
            subjectCodesQuery ? getAcademicSummary(subjectCodesQuery) : Promise.resolve({ data: {} })
        ]);

        if (profileResult.status === "fulfilled") {
            setUser(profileResult.value.data);
            setForm(formFromUser(profileResult.value.data));
            setStats((current) => ({ ...current, battle: profileResult.value.data.stats || {} }));
        } else {
            setError(profileResult.reason?.message || "প্রোফাইল লোড করা যায়নি।");
            setCanRetryLoad(true);
        }

        if (reportResult.status === "fulfilled") {
            const reportData = reportResult.value;
            setStats((current) => ({ ...current, academic: reportData || {} }));
        }
        if (reportResult.status === "rejected") {
            setError((current) => current || "কিছু পরিসংখ্যান লোড করা যায়নি।");
            setCanRetryLoad(true);
        }
        setLoading(false);
    };

    useEffect(() => {
        load();
        return () => {
            if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        };
    }, []);

    useEffect(() => {
        if (!editing) return undefined;
        if (typeof window === "undefined") return undefined;
        const mql = window.matchMedia("(max-width: 767px)");
        const apply = () => {
            const value = mql.matches ? "hidden" : "";
            document.body.style.overflow = value;
            document.documentElement.style.overflow = value;
        };
        apply();
        mql.addEventListener("change", apply);
        return () => {
            mql.removeEventListener("change", apply);
            document.body.style.overflow = "";
            document.documentElement.style.overflow = "";
        };
    }, [editing]);

    useEffect(() => {
        if (!editing) { setSheetVisible(false); return undefined; }
        const id = requestAnimationFrame(() => setSheetVisible(true));
        return () => cancelAnimationFrame(id);
    }, [editing]);

    const stream = STREAMS[form.education_stream] || STREAMS.SCIENCE;
    const classLabel = form.class_level ? formatBanglaNumber(Number(form.class_level)) : "—";
    const avatarUser = { ...user, avatarDisplay: editing ? form.avatarDisplay : user?.avatarDisplay };
    const avatarSource = preview || getBadgePortraitUrl(avatarUser) || user?.avatar?.url || "";
    const changed = JSON.stringify(form) !== JSON.stringify(formFromUser(user));
    const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
    const chooseAvatar = () => inputRef.current?.click();

    const uploadAvatar = async (file) => {
        const previousPreview = preview;
        const objectUrl = URL.createObjectURL(file);
        previewUrlRef.current = objectUrl;
        setPreview(objectUrl);
        setUploading(true);
        setError("");
        setCanRetryLoad(false);
        setSuccess("");
        try {
            const body = new FormData();
            body.append("avatar", file);
            const response = await api("/users/me", { method: "PATCH", body });
            setUser((current) => ({ ...current, ...response.data }));
            setPreview("");
            URL.revokeObjectURL(objectUrl);
            previewUrlRef.current = "";
            setSuccess("প্রোফাইল ছবি হালনাগাদ হয়েছে।");
            cache.invalidate("/academic/level-config");
        } catch (requestError) {
            setPreview(previousPreview);
            URL.revokeObjectURL(objectUrl);
            previewUrlRef.current = previousPreview;
            setError(requestError.message || "প্রোফাইল ছবি আপলোড করা যায়নি।");
        } finally {
            setUploading(false);
        }
    };

    const selectAvatar = (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!editing || !file) return;
        if (!file.type.startsWith("image/")) { setError("শুধু ছবি ফাইল বেছে নিন।"); return; }
        if (file.size > MAX_AVATAR_SIZE) { setError("ছবির আকার ৫ এমবির কম হতে হবে।"); return; }
        void uploadAvatar(file);
    };

    const save = async (event) => {
        event.preventDefault();
        const education_year = educationYearForClass(form.education_level, form.class_level);
        if (saving || !changed || !form.username.trim() || !education_year || !form.education_stream) return;
        setSaving(true);
        setError("");
        setCanRetryLoad(false);
        setSuccess("");
        try {
            const response = await api("/users/me", {
                method: "PATCH",
                body: JSON.stringify({
                    username: form.username.trim(),
                    bio: form.bio,
                    institution: form.institution,
                    education_level: form.education_level,
                    education_year,
                    education_stream: form.education_stream,
                    avatarDisplay: form.avatarDisplay
                })
            });
            setUser((current) => ({ ...current, ...response.data }));
            setForm(formFromUser(response.data));
            setEditing(false);
            setSuccess("আপনার তথ্য হালনাগাদ হয়েছে।");
            try {
                const newLevel = response.data?.profile?.education_level || level;
                const newStream = response.data?.profile?.education_stream || stream;
                const newSubjects = [...mcqSubjectsForLevel(newLevel, newStream), ...cqSubjectsForLevel(newLevel, newStream)];
                const newCodes = [...new Set(newSubjects.flatMap((subject) => (subject.papers || []).map((paper) => paper.code)))];
                const newQuery = newCodes.join(",");
                if (newQuery) {
                    const reportData = await getAcademicSummary(newQuery, { forceRefresh: true });
                    setStats((current) => ({ ...current, academic: reportData || {} }));
                }
            } catch (requestError) {
                setError(requestError.message || "প্রোফাইল হালনাগাদ হয়েছে, তবে অ্যানালিটিক্স রিফ্রেশ করা যায়নি।");
                setCanRetryLoad(true);
            }
        } catch (requestError) {
            setError(requestError.message || "তথ্য সংরক্ষণ করা যায়নি।");
        } finally {
            setSaving(false);
        }
    };

    const cancelEdit = () => {
        setForm(formFromUser(user));
        setEditing(false);
        setError("");
    };

    const handleLogout = async () => {
        if (loggingOut) return;
        setLoggingOut(true);
        setLogoutError("");
        try {
            await logout();
            router.replace("/login");
        } catch (requestError) {
            setLogoutError(requestError.message || "সার্ভার থেকে লগ আউট নিশ্চিত করা যায়নি। আবার চেষ্টা করুন।");
        } finally {
            setLoggingOut(false);
        }
    };

    const changePassword = async (event) => {
        event.preventDefault();
        if (changingPassword || passwordForm.newPassword !== passwordForm.confirmPassword) return;
        setChangingPassword(true);
        setError("");
        setCanRetryLoad(false);
        setSuccess("");
        try {
            await api("/auth/change-password", {
                method: "POST",
                body: JSON.stringify({
                    currentPassword: passwordForm.currentPassword,
                    newPassword: passwordForm.newPassword
                })
            });
            setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
            await logout({ server: false });
            router.replace("/login");
        } catch (requestError) {
            setError(requestError.message || "পাসওয়ার্ড পরিবর্তন করা যায়নি।");
        } finally {
            setChangingPassword(false);
        }
    };

    const battle = stats?.battle || {};
    const academic = stats?.academic || {};
    const mcq = academic.mcq || {};
    const cq = academic.cq || {};
    const battleCount = battle.battle_count || {};
    const performance = battle.performance || {};
    const battleTotal = Number(battleCount.total || 0);
    const battleWins = Number(battleCount.win || 0);
    const battleProgress = battleTotal ? (battleWins / battleTotal) * 100 : 0;
    const mcqProgress = Number(mcq.completion_percentage || 0);
    const cqProgress = cq.total_unique_questions ? (cq.completed_unique_questions / cq.total_unique_questions) * 100 : 0;

    if (loading) return <div className="grid min-h-[60vh] place-items-center"><LoadingState title="প্রোফাইল প্রস্তুত হচ্ছে" detail="আপনার তথ্য লোড করছি…" /></div>;

    const isBadge = getPlayerBadgeInfo(avatarUser).badge && getPlayerBadgeInfo(avatarUser).auraEnabled;

    return (
        <div className="mx-auto max-w-6xl space-y-5">
            {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"><span>{error}</span>{canRetryLoad && <button type="button" onClick={load} className="shrink-0 font-semibold underline underline-offset-4">আবার চেষ্টা</button>}</div>}
            {success && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[.07] px-4 py-3 text-sm text-emerald-200"><Check size={16} />{success}</div>}

            <section className="rounded-2xl border border-white/10 bg-[#191c23] shadow-2xl">
                <div className={`relative h-28 overflow-hidden bg-gradient-to-r ${stream.accent} opacity-50`}>
                    <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full border border-white/20 bg-white/10 blur-2xl" />
                    <div className="absolute bottom-0 left-1/3 h-16 w-1/2 rounded-full bg-white/10 blur-3xl" />
                </div>
                <div className="relative px-5 pb-5 sm:px-8">
                    <div className="-mt-12 flex flex-col gap-5 sm:flex-row sm:items-end">
                        <Avatar user={user} preview={avatarSource} onPick={chooseAvatar} uploading={uploading} editing={editing} />
                        <div className="min-w-0 flex-1 pb-1">
                            <h1 className="inline-flex max-w-full items-center gap-1 truncate text-2xl font-bold text-white sm:text-3xl">
                                <AcademicLevelIcon user={user} />{user?.username || "শিক্ষার্থী"}
                            </h1>
                        </div>
                        <button type="button" onClick={() => setEditing((current) => !current)} className="social-btn-ghost shrink-0 self-start sm:self-end">
                            <Pencil size={15} />{editing ? "বন্ধ করুন" : "সম্পাদনা"}
                        </button>
                    </div>
                    <div className="mt-5 grid min-w-0 gap-3 rounded-2xl border border-white/[.08] bg-[#111318]/75 p-4 sm:grid-cols-2 sm:p-5">
                        <div className="flex min-w-0 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[.06] text-violet-300"><UserRound size={19} /></span><div className="min-w-0"><p className="text-xs text-zinc-500">নাম</p><p className="mt-1 break-words font-semibold text-white">{user?.username || "শিক্ষার্থী"}</p></div></div>
                        <div className="flex min-w-0 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[.06] text-sky-300"><GraduationCap size={19} /></span><div className="min-w-0"><p className="text-xs text-zinc-500">শিক্ষার স্তর</p><p className="mt-1 break-words font-semibold text-white">{educationLevelLabel(form.education_level)} · {classLabel} শ্রেণি</p></div></div>
                        <div className="flex min-w-0 items-start gap-3"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${stream.pill}`}><BookOpen size={18} /></span><div className="min-w-0"><p className="text-xs text-zinc-500">শিক্ষা বিভাগ</p><p className="mt-1 break-words font-semibold text-white">{stream.label}</p></div></div>
                        {form.institution && <div className="sm:col-span-2"><p className="text-xs text-zinc-500">শিক্ষাপ্রতিষ্ঠান</p><p className="mt-1 break-words text-sm text-zinc-200">{form.institution}</p></div>}
                        {form.bio?.trim() && <div className="min-w-0 rounded-xl border border-white/[.06] bg-white/[.025] p-3.5 sm:col-span-2"><p className="text-xs font-medium text-zinc-500">পরিচিতি</p><p className="mt-1.5 break-words text-sm leading-6 text-zinc-300">{form.bio}</p></div>}
                    </div>
                </div>
            </section>

            <div role="tablist" aria-label="প্রোফাইল বিভাগ" className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-[#191c23] p-1.5">
                <button id="profile-analytics-tab" type="button" role="tab" aria-controls="profile-analytics-panel" aria-selected={activeSection === "analytics"} onClick={() => setActiveSection("analytics")} className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${activeSection === "analytics" ? "bg-sky-400/15 text-sky-200 shadow-inner" : "text-zinc-400 hover:bg-white/[.04] hover:text-white"}`}><Activity size={17} />অ্যানালিটিক্স</button>
                <button id="profile-settings-tab" type="button" role="tab" aria-controls="profile-settings-panel" aria-selected={activeSection === "settings"} onClick={() => setActiveSection("settings")} className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${activeSection === "settings" ? "bg-sky-400/15 text-sky-200 shadow-inner" : "text-zinc-400 hover:bg-white/[.04] hover:text-white"}`}><LockKeyhole size={17} />সেটিংস</button>
            </div>

            {editing && (
                <form onSubmit={save} className="hidden md:block panel p-5 sm:p-7">
                    <div className="mb-5 flex items-center justify-between"><div><div className="eyebrow">তথ্য সম্পাদনা</div><h2 className="mt-1 text-xl font-bold text-white">আপনার পরিচয়</h2></div><button type="button" onClick={cancelEdit} className="rounded-lg p-2 text-zinc-500 hover:bg-white/5 hover:text-white" aria-label="সম্পাদনা বন্ধ করুন"><X size={18} /></button></div>
                    <p className="mb-5 text-xs text-zinc-500">প্রোফাইল ছবি বদলাতে পরিচয় কার্ডের ছবির পাশে থাকা ক্যামেরা বোতামটি ব্যবহার করুন।</p>
                    <div className="grid gap-4 md:grid-cols-2">
                        <label className="text-sm text-zinc-400">ইউজারনেম<input className="field mt-2" value={form.username} maxLength={50} onChange={(event) => update("username", event.target.value)} /><span className="mt-1 block text-xs text-zinc-500">ইউজারনেম মাসে একবার পরিবর্তন করা যাবে।</span></label>
                        <label className="text-sm text-zinc-400">শিক্ষাপ্রতিষ্ঠান<input className="field mt-2" value={form.institution} maxLength={160} onChange={(event) => update("institution", event.target.value)} /></label>
                        <label className="text-sm text-zinc-400 md:col-span-2">পরিচিতি<textarea className="field mt-2 min-h-28 resize-y" maxLength={160} value={form.bio} onChange={(event) => update("bio", event.target.value)} /><span className="bangla-digits mt-1 block text-right text-xs text-zinc-500">{formatBanglaNumber(form.bio.length)}/{formatBanglaNumber(160)}</span></label>
                        <label className="text-sm text-zinc-400">শিক্ষার স্তর<select required className="field mt-2" value={form.education_level} onChange={(event) => setForm((current) => ({ ...current, education_level: event.target.value, class_level: "" }))}><option value="">স্তর নির্বাচন করুন</option>{educationLevels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}</select></label>
                        <label className="text-sm text-zinc-400">শ্রেণি<select required className="field mt-2" disabled={!form.education_level} value={form.class_level} onChange={(event) => update("class_level", event.target.value)}><option value="">শ্রেণি নির্বাচন করুন</option>{classOptionsForLevel(form.education_level).map((classOption) => <option key={classOption.value} value={classOption.value}>{formatBanglaNumber(Number(classOption.value))}</option>)}</select></label>
                        <label className="text-sm text-zinc-400">শিক্ষা বিভাগ<select required className="field mt-2" value={form.education_stream} onChange={(event) => update("education_stream", event.target.value)}><option value="">বিভাগ নির্বাচন করুন</option>{educationStreams.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
                        <AvatarDisplaySelector user={user} value={form.avatarDisplay} onChange={(value) => update("avatarDisplay", value)} />
                    </div>
                    <div className="mt-6 flex flex-wrap justify-end gap-2"><button type="button" onClick={cancelEdit} className="ghost">বাতিল</button><button type="submit" disabled={saving || !changed || !form.username.trim()} className="primary flex items-center gap-2"><Check size={16} />{saving ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}</button></div>
                </form>
            )}

            {editing && (
                <div className={`fixed inset-0 z-[70] flex flex-col bg-[#202020] md:hidden transition-transform duration-200 ease-out motion-reduce:transition-none ${sheetVisible ? "translate-y-0" : "translate-y-full"}`}>
                    <header className="min-h-14 shrink-0 px-4 py-2 border-b border-white/[0.08] bg-[#202020]/95 backdrop-blur-xl flex items-center justify-between">
                        <button type="button" onClick={cancelEdit} className="h-11 w-11 rounded-full bg-white/[0.06] flex items-center justify-center text-zinc-200 active:scale-95 transition motion-reduce:transition-none" aria-label="সম্পাদনা বন্ধ করুন"><X size={18} /></button>
                        <div className="flex flex-col items-center leading-tight">
                            <span className="text-[10px] uppercase tracking-widest text-zinc-500">তথ্য হালনাগাদ</span>
                            <h2 className="text-base font-bold text-white">আপনার পরিচয়</h2>
                        </div>
                        <button type="button" onClick={() => sheetFormRef.current?.requestSubmit()} disabled={saving || !changed || !form.username.trim()} className="h-11 w-11 rounded-full bg-[#3b82f6]/15 text-[#93c5fd] flex items-center justify-center disabled:opacity-40 active:scale-95 transition motion-reduce:transition-none" aria-label="সংরক্ষণ করুন"><Check size={18} /></button>
                    </header>

                    <form ref={sheetFormRef} onSubmit={save} className="flex-1 flex flex-col min-h-0">
                        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">

                            {/* ✅ FIX APPLIED HERE: Avatar and Selector are now properly stacked */}
                            <div className="space-y-3">
                                <div className="flex items-center gap-3">
                                    <div className="relative h-16 w-16 shrink-0">
                                        <div className={`grid h-16 w-16 place-items-center rounded-full text-xl font-bold text-white ${isBadge ? "bg-transparent" : "overflow-hidden bg-gradient-to-br from-sky-400 via-indigo-500 to-violet-500 ring-2 ring-amber-400/40"}`}>
                                            {avatarSource ? <img src={avatarSource} alt="প্রোফাইল ছবি" className={`h-full w-full ${isBadge ? "scale-[1.6] object-contain" : "object-cover"}`} /> : (user?.username || "শিক্ষার্থী").slice(0, 1).toUpperCase()}
                                        </div>
                                        <button type="button" onClick={chooseAvatar} disabled={uploading} className="absolute -bottom-1 -right-1 grid h-11 w-11 place-items-center rounded-full border-2 border-[#202020] bg-sky-500 text-white shadow-lg active:scale-95 transition motion-reduce:transition-none disabled:opacity-60" aria-label="প্রোফাইল ছবি বদলান">
                                            {uploading ? <Upload size={14} className="animate-pulse motion-reduce:animate-none" /> : <Camera size={14} />}
                                        </button>
                                    </div>
                                    <p className="text-xs leading-relaxed text-zinc-500">ছবি বদলাতে ক্যামেরা আইকনে ট্যাপ করুন।</p>
                                </div>

                                {/* Moved outside the 64x64px container so it has full width to render */}
                                <AvatarDisplaySelector user={user} value={form.avatarDisplay} onChange={(value) => update("avatarDisplay", value)} mobile />
                            </div>

                            <label className="block">
                                <span className={sheetLabel}>ইউজারনেম</span>
                                <input className={sheetInput} value={form.username} maxLength={50} onChange={(event) => update("username", event.target.value)} autoComplete="username" />
                                <span className="mt-1.5 block text-[11px] leading-relaxed text-zinc-500">ছোট হাতের অক্ষর, সংখ্যা এবং আন্ডারস্কোর (_) ব্যবহার করা যাবে</span>
                            </label>
                            <label className="block">
                                <span className={sheetLabel}>শিক্ষাপ্রতিষ্ঠান</span>
                                <input className={sheetInput} value={form.institution} maxLength={160} onChange={(event) => update("institution", event.target.value)} />
                            </label>
                            <div>
                                <label htmlFor="mobile-bio" className={sheetLabel}>পরিচিতি</label>
                                <div className="relative">
                                    <textarea id="mobile-bio" className="w-full min-h-[104px] rounded-xl border border-white/10 bg-[#26262a] p-3.5 pr-16 text-base leading-relaxed text-white placeholder:text-zinc-500 focus:border-sky-500/60 focus:outline-none resize-y" maxLength={160} value={form.bio} onChange={(event) => update("bio", event.target.value)} />
                                    <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] font-medium text-zinc-500 bangla-digits">{formatBanglaNumber(form.bio.length)}/{formatBanglaNumber(160)}</span>
                                </div>
                            </div>
                            <label className="block">
                                <span className={sheetLabel}>শিক্ষার স্তর</span>
                                <select required className={sheetInput} value={form.education_level} onChange={(event) => setForm((current) => ({ ...current, education_level: event.target.value, class_level: "" }))}>
                                    <option value="">স্তর নির্বাচন করুন</option>
                                    {educationLevels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
                                </select>
                            </label>
                            <label className="block">
                                <span className={sheetLabel}>শ্রেণি</span>
                                <select required className={sheetInput} disabled={!form.education_level} value={form.class_level} onChange={(event) => update("class_level", event.target.value)}>
                                    <option value="">শ্রেণি নির্বাচন করুন</option>
                                    {classOptionsForLevel(form.education_level).map((classOption) => <option key={classOption.value} value={classOption.value}>{formatBanglaNumber(Number(classOption.value))}</option>)}
                                </select>
                            </label>
                            <label className="block">
                                <span className={sheetLabel}>শিক্ষা বিভাগ</span>
                                <select required className={sheetInput} value={form.education_stream} onChange={(event) => update("education_stream", event.target.value)}>
                                    <option value="">বিভাগ নির্বাচন করুন</option>
                                    {educationStreams.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                                </select>
                            </label>
                        </div>
                        <footer className="shrink-0 border-t border-white/[0.08] bg-[#1a1a1f]/95 backdrop-blur-xl px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                            <div className="grid grid-cols-[1fr_1.5fr] gap-2.5">
                                <button type="button" onClick={cancelEdit} className="h-12 rounded-xl border border-white/12 bg-white/[0.05] text-sm font-semibold text-zinc-200 active:scale-[0.98] transition motion-reduce:transition-none">বাতিল</button>
                                <button type="submit" disabled={saving || !changed || !form.username.trim()} className="h-12 rounded-xl bg-[#3b82f6] text-sm font-bold text-white shadow-[0_6px_20px_rgba(59,130,246,0.35)] flex items-center justify-center gap-1.5 active:scale-[0.98] transition motion-reduce:transition-none disabled:opacity-50 disabled:cursor-not-allowed">
                                    <Check size={16} />{saving ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
                                </button>
                            </div>
                        </footer>
                    </form>
                </div>
            )}

            {!editing && activeSection === "analytics" && (
                <section id="profile-analytics-panel" role="tabpanel" aria-labelledby="profile-analytics-tab" className="space-y-4">
                    <div className="relative isolate overflow-hidden rounded-3xl border border-white/[.09] bg-gradient-to-r from-sky-500/[.13] via-violet-500/[.10] to-rose-500/[.12] px-4 py-4 shadow-[0_16px_40px_rgba(0,0,0,.2)] sm:px-6 sm:py-5">
                        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-48 w-48 rounded-full bg-violet-400/[.15] blur-3xl" />
                        <div className="relative flex items-center gap-3">
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/15 bg-white/[.08] text-sky-100 shadow-inner"><Activity size={21} /></span>
                            <div className="min-w-0"><p className="text-sm font-extrabold tracking-wide text-white sm:text-base">তোমার অগ্রগতি</p><p className="mt-1 text-xs leading-5 text-zinc-300">MCQ, CQ আর ব্যাটলে—প্রতিটি চেষ্টাই তোমাকে এগিয়ে নিচ্ছে।</p></div>
                        </div>
                    </div>
                    <div className="grid min-w-0 gap-4 lg:grid-cols-3">
                        <AnalyticsPanel icon={Trophy} title="ব্যাটল" caption="প্রতিযোগিতা, পারফরম্যান্স ও ধারাবাহিকতা" progress={battleProgress} progressLabel="জয়ের হার" accent="amber">
                            <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-amber-300/15 bg-gradient-to-br from-amber-300/[.10] to-orange-400/[.035] p-3.5">
                                <div className="min-w-0"><p className="text-[11px] font-medium text-amber-100/70">মোট ব্যাটল পয়েন্ট</p><p className="bangla-digits mt-1 text-3xl font-black tracking-tight text-white">{formatBanglaNumber(battle.battle_points || 0, true)}</p><p className="mt-1 text-[10px] text-amber-100/55">{formatBanglaNumber(battleTotal)}টি ম্যাচ খেলা হয়েছে</p></div>
                                <ProgressRing value={battleProgress} accent="amber" label="জয়ের হার" />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <AnalyticsMetric accent="amber" label="জয় · হার · ড্র" value={`${formatBanglaNumber(battleWins)} · ${formatBanglaNumber(battleCount.losses || 0)} · ${formatBanglaNumber(battleCount.draw || 0)}`} />
                                <AnalyticsMetric accent="amber" label="উত্তরের নির্ভুলতা" value={`${formatBanglaNumber(Math.round(performance.accuracy || 0))}%`} detail={`${formatBanglaNumber(performance.correct_answers || 0)}টি সঠিক`} />
                                <AnalyticsMetric accent="amber" label="বর্তমান স্ট্রিক" value={`${formatBanglaNumber(battle.streak?.currentStreak || 0)} দিন`} />
                                <AnalyticsMetric accent="amber" label="সেরা স্ট্রিক" value={`${formatBanglaNumber(battle.streak?.longest_streak || 0)} দিন`} />
                            </div>
                        </AnalyticsPanel>
                        <AnalyticsPanel icon={BookOpen} title="MCQ অনুশীলন" caption="প্রশ্ন সমাধান ও উত্তরের নির্ভুলতা" progress={mcqProgress}>
                            <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-sky-300/15 bg-gradient-to-br from-sky-300/[.10] to-indigo-400/[.035] p-3.5">
                                <div className="min-w-0"><p className="text-[11px] font-medium text-sky-100/70">সম্পন্ন প্রশ্ন</p><p className="bangla-digits mt-1 text-3xl font-black tracking-tight text-white">{formatBanglaNumber(mcq.completed_questions || 0)}</p><p className="mt-1 text-[10px] text-sky-100/55">মোট {formatBanglaNumber(mcq.total_questions || 0)}টি প্রশ্ন</p></div>
                                <ProgressRing value={mcqProgress} accent="sky" label="MCQ সম্পন্নের হার" />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <AnalyticsMetric label="বাকি প্রশ্ন" value={formatBanglaNumber(Math.max(0, Number(mcq.total_questions || 0) - Number(mcq.completed_questions || 0)))} />
                                <AnalyticsMetric label="সঠিক উত্তর" value={formatBanglaNumber(mcq.total_right_answer || 0)} />
                                <AnalyticsMetric label="নির্ভুলতা" value={`${formatBanglaNumber(Math.round(mcq.accuracy || 0))}%`} />
                                <AnalyticsMetric label="মোট চেষ্টা" value={formatBanglaNumber(mcq.total_attempts || 0)} />
                            </div>
                        </AnalyticsPanel>
                        <AnalyticsPanel icon={BookOpen} title="CQ অনুশীলন" caption="ইউনিক CQ ও অধ্যায় সম্পন্নের হিসাব" progress={cqProgress} accent="violet">
                            <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-violet-300/15 bg-gradient-to-br from-violet-300/[.11] to-fuchsia-400/[.035] p-3.5">
                                <div className="min-w-0"><p className="text-[11px] font-medium text-violet-100/70">সম্পন্ন ইউনিক CQ</p><p className="bangla-digits mt-1 text-3xl font-black tracking-tight text-white">{formatBanglaNumber(cq.completed_unique_questions || 0)}</p><p className="mt-1 text-[10px] text-violet-100/55">মোট {formatBanglaNumber(cq.total_unique_questions || 0)}টি CQ</p></div>
                                <ProgressRing value={cqProgress} accent="violet" label="CQ সম্পন্নের হার" />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <AnalyticsMetric accent="violet" label="বাকি CQ" value={formatBanglaNumber(Math.max(0, Number(cq.total_unique_questions || 0) - Number(cq.completed_unique_questions || 0)))} />
                                <AnalyticsMetric accent="violet" label="সম্পন্ন অধ্যায়" value={`${formatBanglaNumber(cq.completed_chapters_count || 0)} / ${formatBanglaNumber(cq.total_chapters_count || 0)}`} detail="মোট অধ্যায়" />
                            </div>
                        </AnalyticsPanel>
                    </div>
                </section>
            )}

            {!editing && activeSection === "settings" && (
                <section id="profile-settings-panel" role="tabpanel" aria-labelledby="profile-settings-tab" className="space-y-4">
                    <AuraSettingsToggle player={user} onPlayerUpdated={setUser} />
                    <div className="grid gap-4 lg:grid-cols-[.8fr_1.2fr]">
                        <section className="min-w-0 rounded-2xl border border-white/10 bg-[#191c23] p-5 sm:p-6">
                            <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-sky-400/20 bg-sky-400/[.07] text-sky-300"><Mail size={18} /></span><div className="min-w-0"><h3 className="font-semibold text-white">ইমেইল ঠিকানা</h3><p className="mt-1 break-all text-sm text-zinc-400">{user?.email || "—"}</p></div></div>
                            <Link href="/forgot-password" className="mt-5 inline-flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.03] px-4 text-sm font-medium text-zinc-200 transition hover:border-sky-400/30 hover:bg-sky-400/[.05]">
                                <span className="flex items-center gap-2"><KeyRound size={16} className="text-sky-300" />পাসওয়ার্ড ভুলে গেছেন?</span><ArrowRight size={16} className="shrink-0 text-zinc-500" />
                            </Link>
                        </section>
                        <section className="min-w-0 rounded-2xl border border-white/10 bg-[#191c23] p-5 sm:p-6">
                            <div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet-400/20 bg-violet-400/[.07] text-violet-300"><LockKeyhole size={18} /></span><div><h3 className="font-semibold text-white">পাসওয়ার্ড পরিবর্তন</h3><p className="mt-1 text-xs text-zinc-500">নতুন পাসওয়ার্ড সেট করলে সব ডিভাইস থেকে সাইন আউট হবে।</p></div></div>
                            <form onSubmit={changePassword} className="mt-5 space-y-3">
                                <label className="block text-xs text-zinc-400">বর্তমান পাসওয়ার্ড<input required minLength={4} maxLength={100} autoComplete="current-password" type="password" className={sheetInput + " mt-1.5"} value={passwordForm.currentPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))} /></label>
                                <label className="block text-xs text-zinc-400">নতুন পাসওয়ার্ড<input required minLength={8} maxLength={100} autoComplete="new-password" type="password" className={sheetInput + " mt-1.5"} value={passwordForm.newPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))} /></label>
                                <label className="block text-xs text-zinc-400">নতুন পাসওয়ার্ড নিশ্চিত করুন<input required minLength={8} maxLength={100} autoComplete="new-password" type="password" className={sheetInput + " mt-1.5"} value={passwordForm.confirmPassword} onChange={(event) => setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))} /></label>
                                {passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword && <p className="text-xs text-rose-300">দুটি নতুন পাসওয়ার্ড মিলছে না।</p>}
                                <button type="submit" disabled={changingPassword || !passwordForm.currentPassword || passwordForm.newPassword.length < 8 || passwordForm.newPassword !== passwordForm.confirmPassword} className="primary mt-2 flex min-h-12 w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"><KeyRound size={16} />{changingPassword ? "পরিবর্তন হচ্ছে…" : "পাসওয়ার্ড পরিবর্তন করুন"}</button>
                            </form>
                        </section>
                    </div>
                    <section className="flex flex-col gap-4 rounded-2xl border border-rose-400/15 bg-rose-400/[.035] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                        <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-rose-400/20 bg-rose-400/[.08] text-rose-300"><LogOut size={18} /></span><div><h3 className="font-semibold text-white">সাইন আউট</h3><p className="mt-1 text-xs leading-5 text-zinc-500">এই ডিভাইসের সেশন নিরাপদে বন্ধ করুন।</p></div></div>
                        <button type="button" disabled={loggingOut} onClick={handleLogout} className="min-h-11 rounded-xl border border-rose-400/25 px-5 text-sm font-semibold text-rose-200 transition hover:bg-rose-400/10 disabled:opacity-50">{loggingOut ? "সাইন আউট হচ্ছে…" : "লগ আউট"}</button>
                    </section>
                    {logoutError && <p role="alert" className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">{logoutError}</p>}
                </section>
            )}

            <input ref={inputRef} type="file" accept="image/*" disabled={!editing || uploading} className="sr-only" onChange={selectAvatar} />
        </div>
    );
}