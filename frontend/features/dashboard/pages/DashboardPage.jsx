// features/dashboard/pages/DashboardPage.jsx
"use client";
import { useEffect, useState } from "react";
import DashboardActions from "@/features/dashboard/components/DashboardActions";
import DashboardReport from "@/features/dashboard/components/DashboardReport";
import DashboardLeaderboard from "@/features/dashboard/components/DashboardLeaderboard";
import DashboardStreakCard from "@/features/dashboard/components/DashboardStreakCard";
import RuleBookButton from "@/features/dashboard/components/RuleBookButton";
import { useAuth } from "@/hooks/useAuth";
import { useAnalytics } from "@/contexts/AnalyticsProvider";
// ✅ ADDED: Import subject helpers to build the academic query
import { academySubjectsForLevel as mcqSubjectsForLevel } from "@/lib/mcqData";
import { academySubjectsForLevel as cqSubjectsForLevel } from "@/lib/cqData";

export default function DashboardPage() {
  const { user } = useAuth();
  // ✅ ADDED: getAcademicSummary to fetch MCQ/CQ progress
  const { getDashboardSnapshot, getAcademicSummary, resumeVersion } = useAnalytics();
  const userId = String(user?._id || "");
  
  // ✅ ADDED: Compute subject codes for the current user's level/stream
  const level = user?.profile?.education_level || "HSC";
  const stream = user?.profile?.education_stream || "SCIENCE";
  const subjects = [...mcqSubjectsForLevel(level, stream), ...cqSubjectsForLevel(level, stream)];
  const codes = [...new Set(subjects.flatMap((subject) => (subject.papers || []).map((paper) => paper.code)))];
  const subjectCodesQuery = codes.join(", ");

  const [snapshot, setSnapshot] = useState({ entries: [], rank: null, loading: true, error: false });
  // ✅ ADDED: State for academic report
  const [academicReport, setAcademicReport] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let current = true;
    let revalidated = false;
    setSnapshot((previous) => ({
      ...previous,
      loading: previous.entries.length === 0 && !previous.rank,
      error: false
    }));

    const applyResponse = (response) => ({
      entries: Array.isArray(response?.entries) ? response.entries : [],
      rank: response?.mine || null,
      loading: false,
      error: false
    });

    getDashboardSnapshot({
      staleWhileRevalidate: true,
      onRevalidate: (response) => {
        if (!current) return;
        revalidated = true;
        setSnapshot(applyResponse(response));
      }
    })
      .then((response) => {
        if (!current || revalidated) return;
        setSnapshot(applyResponse(response));
      })
      .catch(() => {
        if (!current) return;
        setSnapshot((previous) => ({ ...previous, loading: false, error: true }));
      });

    // ✅ ADDED: Fetch academic summary for MCQ/CQ progress bars
    if (subjectCodesQuery) {
      getAcademicSummary(subjectCodesQuery, {
        staleWhileRevalidate: true,
        onRevalidate: (response) => {
          if (!current) return;
          setAcademicReport(response);
        }
      })
        .then((response) => {
          if (!current) return;
          setAcademicReport(response);
        })
        .catch(() => {});
    }

    return () => { current = false; };
  }, [retryKey, userId, getDashboardSnapshot, getAcademicSummary, resumeVersion, subjectCodesQuery]);

  const retry = () => setRetryKey((key) => key + 1);

  return (
    <div className="mx-auto flex max-w-[1500px] flex-col gap-3 lg:h-[calc(100vh-3rem)] lg:overflow-hidden">
      <header className="hidden shrink-0 md:block">
        <h1 className="text-[2rem] font-semibold leading-tight tracking-wide text-white">Dashboard</h1>
      </header>
      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)] lg:grid-rows-[auto_minmax(0,1fr)]">
        <div className="lg:col-start-2 lg:row-start-1 lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col">
          <div className="flex flex-col gap-3">
            <DashboardStreakCard rank={snapshot.rank} loading={snapshot.loading} error={snapshot.error} />
          </div>
        </div>
        <div className="lg:col-start-1 lg:row-start-1 lg:min-w-0">
          <div className="mb-3">
            <RuleBookButton />
          </div>
          <DashboardActions />
        </div>
        <div className="lg:col-start-1 lg:row-start-2 lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col">
          <DashboardReport
            leaderboard={snapshot.entries.slice(0, 3)}
            mine={snapshot.rank}
            profileStats={academicReport} // ✅ ADDED: Pass fetched academic stats
            comparisonLoading={snapshot.loading}
            comparisonError={snapshot.error}
            retryComparison={retry}
          />
        </div>
        <div className="lg:col-start-2 lg:row-start-2 lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col">
          <DashboardLeaderboard
            entries={snapshot.entries.slice(0, 5)}
            mine={snapshot.rank}
            currentUser={user}
            loading={snapshot.loading}
            error={snapshot.error}
            onRetry={retry}
          />
        </div>
      </div>
    </div>
  );
}