"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Atom, BookOpen, Brain, Calculator, FlaskConical, Landmark, Layers3, MessageCircle, RefreshCw, Target, TrendingUp } from "lucide-react";
import { academySubjectsForLevel as mcqSubjectsForLevel } from "@/lib/mcqData";
import { academySubjectsForLevel as cqSubjectsForLevel } from "@/lib/cqData";
import academicInteractions from "@/data/academic-interaction.json";
import AcademyMetric from "@/features/academy/components/AcademyMetric";
import AcademicProgressCard from "@/features/academic/components/AcademicProgressCard";
import SubjectArtwork from "@/features/academy/components/SubjectArtwork";
import { useAuth } from "@/hooks/useAuth";
import { useAnalytics } from "@/contexts/AnalyticsProvider";
import { cache, cacheKeys } from "@/lib/cache";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { educationStreams, educationLevelLabel } from "@/lib/education";

const subjectMetricIcons = [Atom, BookOpen, Calculator, FlaskConical, Landmark, Brain];
const subjectCardThemes = [
  { border: "border-violet-300/30", accent: "text-violet-200", accentColor: "#a78bfa", glow: "rgba(167,139,250,.31)", colors: ["#21183a", "#11151e", "#29182e"] },
  { border: "border-cyan-300/30", accent: "text-cyan-200", accentColor: "#67e8f9", glow: "rgba(34,211,238,.27)", colors: ["#102838", "#11151e", "#142b36"] },
  { border: "border-rose-300/30", accent: "text-rose-200", accentColor: "#fda4af", glow: "rgba(251,113,133,.28)", colors: ["#2a1622", "#14151e", "#301726"] },
  { border: "border-emerald-300/30", accent: "text-emerald-200", accentColor: "#6ee7b7", glow: "rgba(52,211,153,.25)", colors: ["#102922", "#11151e", "#15302b"] }
];

function boundedPercent(value) {
  const percentage = Number(value);
  return Number.isFinite(percentage) ? Math.min(100, Math.max(0, percentage)) : 0;
}

function AccuracyRing({ percentage, accent = "cyan" }) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - boundedPercent(percentage) / 100);
  const ringColors = {
    cyan: { glow: "bg-cyan-400/5", stroke: "stroke-cyan-300", dot: "#22d3ee", shadow: "drop-shadow-[0_0_3px_rgba(34,211,238,.18)]" },
    violet: { glow: "bg-violet-400/5", stroke: "stroke-violet-300", dot: "#c4b5fd", shadow: "drop-shadow-[0_0_3px_rgba(167,139,250,.18)]" }
  };
  const colors = ringColors[accent] || ringColors.cyan;
  return (
    <div aria-hidden="true" className="relative grid h-[76px] w-[76px] place-items-center">
      <span className={`absolute inset-3 rounded-full ${colors.glow} blur-md`} />
      <svg viewBox="0 0 72 72" className={`relative h-[68px] w-[68px] ${colors.shadow}`}>
        <circle cx="36" cy="36" r={radius} fill="none" strokeWidth="6" className="stroke-zinc-700" />
        <circle cx="36" cy="36" r={radius} fill="none" strokeWidth="6" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} transform="rotate(-90 36 36)" className={`${colors.stroke} transition-[stroke-dashoffset] duration-700`} />
        <circle cx="36" cy="6" r="2.5" fill={colors.dot} />
      </svg>
    </div>
  );
}

function CompletionSegments({ percentage, accent = "emerald" }) {
  const progress = boundedPercent(percentage) / 20;
  const segmentColors = {
    emerald: { border: "border-emerald-500/25", background: "bg-emerald-500/[.035]", fill: "bg-emerald-400" },
    cyan: { border: "border-cyan-500/25", background: "bg-cyan-500/[.035]", fill: "bg-cyan-300" }
  };
  const colors = segmentColors[accent] || segmentColors.emerald;
  return (
    <div aria-hidden="true" className={`flex items-center gap-1.5 rounded-xl border ${colors.border} ${colors.background} px-2.5 py-3`}>
      {Array.from({ length: 5 }, (_, index) => {
        const fill = Math.min(1, Math.max(0, progress - index));
        return (
          <span key={index} className="h-3 w-4 overflow-hidden rounded-full border border-white/10 bg-zinc-700 sm:w-5">
            <span className={`block h-full rounded-full ${colors.fill} transition-[width] duration-500`} style={{ width: `${fill * 100}%` }} />
          </span>
        );
      })}
    </div>
  );
}

function SubjectIconGrid() {
  return (
    <div aria-hidden="true" className="grid grid-cols-3 gap-1.5">
      {subjectMetricIcons.map((Icon, index) => (
        <span key={index} className="grid h-8 w-8 place-items-center rounded-lg border border-violet-400/20 bg-violet-500/10 text-violet-200 shadow-[0_0_12px_rgba(139,92,246,.12)]">
          <Icon size={14} />
        </span>
      ))}
    </div>
  );
}

function ProgressBar({ percentage, accent = "cyan" }) {
  const barColors = { cyan: "bg-cyan-300", violet: "bg-violet-300", emerald: "bg-emerald-400" };
  return (
    <div aria-hidden="true" className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-700 sm:h-2 sm:w-24">
      <div className={`h-full rounded-full ${barColors[accent] || barColors.cyan} transition-[width] duration-700`} style={{ width: `${boundedPercent(percentage)}%` }} />
    </div>
  );
}

function pickAcademicInteraction() {
  const characters = academicInteractions.filter((character) =>
    typeof character?.imageUrl === "string" &&
    character.imageUrl.trim() &&
    Array.isArray(character.dialogues) &&
    character.dialogues.some((dialogue) => typeof dialogue === "string" && dialogue.trim())
  );
  if (!characters.length) return null;
  const character = characters[Math.floor(Math.random() * characters.length)];
  const dialogues = character.dialogues.filter((dialogue) =>
    typeof dialogue === "string" && dialogue.trim()
  );
  return { imageUrl: character.imageUrl, dialogue: dialogues[Math.floor(Math.random() * dialogues.length)] };
}

function pickSubjectCardTheme() {
  return subjectCardThemes[Math.floor(Math.random() * subjectCardThemes.length)];
}

function MobileAcademySubjectCard({ count, catalogLabel, interaction, theme }) {
  const palette = theme || subjectCardThemes[0];
  return (
    <div className={`relative min-h-[224px] overflow-hidden rounded-2xl border p-4 shadow-[0_16px_38px_rgba(0,0,0,.32)] sm:hidden ${palette.border}`}
      style={{ backgroundImage: `radial-gradient(ellipse at 78% 68%, ${palette.glow}, transparent 55%), linear-gradient(125deg, ${palette.colors[0]}, ${palette.colors[1]} 58%, ${palette.colors[2]})` }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/25 to-transparent" />
      {interaction && (<>
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 h-44 w-[54%] rounded-full blur-3xl" style={{ backgroundColor: palette.glow }} />
        <img src={interaction.imageUrl} alt="" draggable="false" className="absolute bottom-0 right-0 z-0 h-[226px] w-[56%] object-contain object-bottom drop-shadow-[0_10px_20px_rgba(0,0,0,.55)]" />
      </>)}
      <div className="relative z-10 flex min-h-[192px] w-[52%] flex-col">
        <div className={`flex items-center gap-1.5 text-xs font-medium leading-tight ${palette.accent}`}>
          <Layers3 className="shrink-0" size={16} />
          <span>মোট বিষয়</span>
        </div>
        <div className="bangla-digits mt-1.5 text-[32px] font-bold leading-none tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,.35)]">{count}</div>
        <div className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-white/65">{catalogLabel}</div>
        {interaction && (
          <div style={{ borderLeftColor: palette.accentColor }} className="relative z-10 mt-auto rounded-2xl rounded-bl-sm border border-white/65 border-l-4 bg-gradient-to-br from-white via-violet-50 to-fuchsia-50 px-3 py-2.5 shadow-[0_8px_22px_rgba(0,0,0,.28)]">
            <div className={`mb-1 flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-[.08em] ${palette.accent}`}>
              <MessageCircle size={12} />
              <span>আজকের কথা</span>
            </div>
            <span className="line-clamp-3 text-[14px] font-bold leading-[1.4] text-zinc-950">{interaction.dialogue}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Academy() {
  const { user } = useAuth();
  const { getAcademicSummary, getCatalogStats, invalidateAcademic, resumeVersion, cache } = useAnalytics();
  const isGuest = !user;
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reportError, setReportError] = useState(false);
  const [companion, setCompanion] = useState(null);
  const [subjectCardTheme, setSubjectCardTheme] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const profileStream = user?.profile?.education_stream || "SCIENCE";
  const profileLevel = user?.profile?.education_level || "HSC";
  const [contentType, setContentType] = useState("mcq");

  useEffect(() => {
    setCompanion(pickAcademicInteraction());
    setSubjectCardTheme(pickSubjectCardTheme());
  }, []);

  const mcqSubjects = mcqSubjectsForLevel(profileLevel, profileStream);
  const cqSubjects = cqSubjectsForLevel(profileLevel, profileStream);
  const subjects = contentType === "cq" ? cqSubjects : mcqSubjects;

  const subjectCodesQuery = [...new Set(
    [...mcqSubjects, ...cqSubjects].flatMap((subject) => subject.papers.map((paper) => paper.code))
  )].join(",");

  useEffect(() => {
    if (!subjectCodesQuery) { setReport(null); setLoading(false); return; }
    const cacheKey = cacheKeys.academicReport(subjectCodesQuery);
    const cachedMeta = cache.getWithMeta(cacheKey);
    if (cachedMeta && cachedMeta.data) {
      setReport(cachedMeta.data);
      setReportError(false);
      if (cachedMeta.isStale) {
        getAcademicSummary(subjectCodesQuery, {
          staleWhileRevalidate: true,
          onRevalidate: (freshData) => { setReport(freshData); }
        }).catch(() => {});
      }
      setLoading(false);
      return;
    }
    setLoading(true);
    setReportError(false);

    const fetcher = isGuest
      ? getCatalogStats(subjectCodesQuery).then(data => {
          let totalMcq = 0, totalUniqueCq = 0;
          if (data?.mcq) {
            for (const code of Object.keys(data.mcq)) {
              const chapters = data.mcq[code]?.chapters || [];
              for (const ch of chapters) {
                totalMcq += ch.total_questions || 0;
              }
            }
          }
          if (data?.cq) {
            for (const code of Object.keys(data.cq)) {
              const chapters = data.cq[code]?.chapters || [];
              for (const ch of chapters) {
                const uniqueCount = ch.total_unique_cqs || 0;
                const totalCount = ch.total_cqs || 0;
                totalUniqueCq += (uniqueCount > 0 ? uniqueCount : totalCount);
              }
            }
          }
          return {
            mcq: {
              total_questions: totalMcq,
              completed_questions: 0,
              total_right_answer: 0,
              total_wrong_answer: 0,
              total_attempts: 0,
              completion_percentage: 0,
              accuracy: 0
            },
            cq: {
              total_unique_questions: totalUniqueCq,
              completed_unique_questions: 0,
              total_chapters_count: Object.keys(data?.cq || {}).length,
              completed_chapters_count: 0
            }
          };
        })
      : getAcademicSummary(subjectCodesQuery);

    fetcher
      .then((data) => {
        setReport(data);
      })
      .catch((err) => {
        setReportError(true);
      })
      .finally(() => { setLoading(false); });
  }, [subjectCodesQuery, getAcademicSummary, getCatalogStats, resumeVersion, cache, isGuest]);

  useEffect(() => {
    const queryType = new URLSearchParams(window.location.search).get("type");
    if (queryType === "cq" || queryType === "mcq") setContentType(queryType);
  }, []);

  const selectContentType = (type) => {
    setContentType(type);
    window.history.replaceState(null, "", `/academy?type=${type}`);
  };

  const handleRefresh = async () => {
    if (refreshing || !subjectCodesQuery) return;
    setRefreshing(true);
    invalidateAcademic();
    try {
      const data = await getAcademicSummary(subjectCodesQuery, { forceRefresh: true });
      setReport(data);
      setReportError(false);
    } catch { setReportError(true); }
    finally { setRefreshing(false); }
  };

  const mcqTotals = report?.mcq || {};
  const cqTotals = report?.cq || {};
  const formatRatio = (completed, total) => `${formatBanglaNumber(completed || 0)} / ${formatBanglaNumber(total || 0)}`;
  const ratioPercentage = (completed, total) => total > 0 ? boundedPercent((completed / total) * 100) : 0;
  const analyticsLoading = loading && Boolean(subjectCodesQuery);
  const accuracyValue = mcqTotals?.accuracy !== undefined ? `${formatBanglaNumber(mcqTotals.accuracy)}%` : "0%";
  const completionValue = mcqTotals?.completion_percentage !== undefined ? `${formatBanglaNumber(mcqTotals.completion_percentage)}%` : "0%";
  const cqChapterPercentage = ratioPercentage(cqTotals?.completed_chapters_count || 0, cqTotals?.total_chapters_count || 0);
  const cqQuestionPercentage = ratioPercentage(cqTotals?.completed_unique_questions || 0, cqTotals?.total_unique_questions || 0);
  const cqChaptersValue = cqTotals ? formatRatio(cqTotals.completed_chapters_count, cqTotals.total_chapters_count) : "0 / 0";
  const cqQuestionsValue = cqTotals ? formatRatio(cqTotals.completed_unique_questions, cqTotals.total_unique_questions) : "0 / 0";
  const subjectCount = subjects.length;
  const currentStream = educationStreams.find((stream) => stream.value === profileStream);
  const catalogLabel = `${educationLevelLabel(profileLevel)} · ${currentStream?.label || ""}`.trim();

  return (
    <>
      <header className="mb-5 hidden sm:block sm:mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">Academic</h1>
            <p className="mt-1 text-sm leading-relaxed text-zinc-400">পড়াশোনা বাদ দিয়ে আগে নিজের অবস্থাটা দেখে নাও।</p>
          </div>
          <button type="button" onClick={handleRefresh} disabled={refreshing || loading}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10 disabled:cursor-wait disabled:opacity-50" title="তথ্য হালনাগাদ করুন">
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "হালনাগাদ হচ্ছে…" : "হালনাগাদ"}
          </button>
        </div>
      </header>
      <div className="mb-5"><AcademicProgressCard user={user} /></div>
      <div className="mb-8 grid grid-cols-2 items-stretch gap-2 sm:grid-cols-3 sm:gap-4">
        {contentType === "mcq" ? (<>
          <AcademyMetric accent="cyan" icon={Target} label="সঠিক উত্তরের হার" value={accuracyValue} detail={`মোট চেষ্টা: ${formatBanglaNumber(mcqTotals?.total_attempts || 0)}`} visual={<AccuracyRing percentage={mcqTotals?.accuracy} />} mobileVisual={<ProgressBar percentage={mcqTotals?.accuracy} />} />
          <AcademyMetric accent="emerald" icon={TrendingUp} label="সম্পন্ন প্রশ্ন" value={completionValue} detail={`সম্পন্ন: ${formatBanglaNumber(mcqTotals?.completed_questions || 0)} / ${formatBanglaNumber(mcqTotals?.total_questions || 0)}`} visual={<ProgressBar percentage={mcqTotals?.completion_percentage} accent="emerald" />} mobileVisual={<ProgressBar percentage={mcqTotals?.completion_percentage} accent="emerald" />} />
        </>) : (<>
          <AcademyMetric accent="violet" icon={Layers3} label="সম্পন্ন অধ্যায়" value={cqChaptersValue} detail="সব ইউনিক CQ শেষ হলে অধ্যায় সম্পন্ন" visual={<AccuracyRing percentage={cqChapterPercentage} accent="violet" />} mobileVisual={<ProgressBar percentage={cqChapterPercentage} accent="violet" />} />
          <AcademyMetric accent="emerald" icon={Brain} label="সম্পন্ন ইউনিক প্রশ্ন" value={cqQuestionsValue} detail={`${formatBanglaNumber(Math.round(cqQuestionPercentage))}% সম্পন্ন`} visual={<CompletionSegments percentage={cqQuestionPercentage} />} mobileVisual={<ProgressBar percentage={cqQuestionPercentage} accent="emerald" />} />
        </>)}
        <div className="col-span-2 sm:col-span-1">
          <div className="sm:hidden"><MobileAcademySubjectCard count={formatBanglaNumber(subjectCount)} catalogLabel={catalogLabel} interaction={companion} theme={subjectCardTheme} /></div>
          <div className="hidden sm:block"><AcademyMetric accent="violet" icon={Layers3} label="বিষয়" value={formatBanglaNumber(subjectCount)} detail={catalogLabel} visual={<SubjectIconGrid />} /></div>
        </div>
      </div>
      <section aria-label="প্রশ্নের ধরন বেছে নিন" className="mb-7 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/[.025] p-2 sm:gap-3 sm:p-3">
        {[["mcq", "MCQ", "বহুনির্বাচনি"], ["cq", "CQ", "সৃজনশীল"]].map(([type, label, description]) => {
          const active = contentType === type;
          return (
            <button key={type} type="button" aria-pressed={active} onClick={() => selectContentType(type)}
              className={`flex min-h-8 flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-2 text-center transition sm:min-h-[68px] ${active ? "border-sky-200/30 bg-sky-200/[.1] text-white shadow-[0_6px_24px_rgba(56,189,248,.09)]" : "border-transparent text-white/65 hover:border-white/10 hover:bg-white/[.04] hover:text-white"}`}>
              <span className="text-sm font-bold sm:text-base">{label}</span>
            </button>
          );
        })}
      </section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow hidden sm:block">{contentType.toUpperCase()} ক্যাটালগ</div>
          <h2 className="mt-1 hidden sm:block font-serif text-2xl">একটি বিষয় বেছে নিন</h2>
        </div>
        <div className="flex items-center gap-3 m-auto sm:m-0">
          <span className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5 text-xs text-white/70">{catalogLabel} · {formatBanglaNumber(subjects.length)}টি বিষয়</span>
        </div>
      </div>
      {subjects.length ? (
        <div className="grid gap-3 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => {
            const card = (
              <div className={`academy-subject-card academy-subject-card-${subject.shortCode} group relative isolate overflow-hidden rounded-2xl border border-white/10 border-t px-0 transition-all duration-300 hover:-translate-y-0.5`}>
                <SubjectArtwork code={subject.shortCode} variant="academy" />
                <div className="relative z-10 flex min-h-[112px] flex-col justify-between p-4 sm:min-h-64 sm:p-7">
                  <div className="flex items-center justify-between">
                    <BookOpen className="text-white/60 transition group-hover:scale-110 group-hover:text-white sm:text-white/75" size={22} />
                  </div>
                  <div>
                    <h3 className="max-w-full font-serif text-[26px] leading-tight text-white sm:max-w-[18rem] sm:text-3xl sm:leading-tight">{subject.name}</h3>
                    <div className="mt-2 flex items-center justify-between text-[10px] text-white/60 sm:mt-4 sm:text-sm sm:text-white/75">
                      <span className="bangla-digits">{formatBanglaNumber(subject.totalChapters)}টি অধ্যায়</span>
                      <span className="flex items-center gap-1 text-white/80 sm:text-white">বিষয় খুলুন <ArrowRight size={13} /></span>
                    </div>
                  </div>
                </div>
              </div>
            );
            return (
              <Link key={subject.code} href={`/academy/${subject.code}?type=${contentType}&stream=${profileStream.toLowerCase()}&paper=${subject.papers[0].paper}`}>
                {card}
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="panel p-10 text-center">
          <BookOpen className="mx-auto text-white/35" size={30} />
          <h3 className="mt-3 text-lg font-semibold">এই শিক্ষাস্তরের বিষয় এখনো ক্যাটালগে নেই</h3>
          <p className="muted mt-2">এই স্তরের বিষয় ক্যাটালগে পাওয়া যায়নি।</p>
        </div>
      )}
    </>
  );
}