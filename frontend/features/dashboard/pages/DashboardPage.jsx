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

export default function DashboardPage() {
  const { user } = useAuth();
  const { getDashboardSnapshot, getBattleAnalytics, resumeVersion } = useAnalytics();
  const userId = String(user?._id || "");
  const [snapshot, setSnapshot] = useState({ entries: [], rank: null, loading: true, error: false });
  const [battleScore, setBattleScore] = useState(0);
  // ✅ FIX: Track the loading state of the battle score separately
  const [battleScoreLoading, setBattleScoreLoading] = useState(true);
  // ✅ FIX: The global rank lives in /battle/analytics (summary.position).
  // /leaderboard/dashboard returns mine.position = null for players outside the top ranks.
  const [battleRank, setBattleRank] = useState(null);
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
    // ✅ FIX: Fetch battle analytics and track its loading state
    if (user) {
      setBattleScoreLoading(true);
      const applyAnalytics = (response) => {
        if (!current) return;
        setBattleScore(Number(response?.summary?.battleScore) || 0);
        const rawPos = Number(response?.summary?.position);
        setBattleRank(Number.isFinite(rawPos) && rawPos > 0 ? rawPos : null);
      };
      getBattleAnalytics({
        staleWhileRevalidate: true,
        onRevalidate: applyAnalytics
      })
        .then(applyAnalytics)
        .catch(() => { })
        .finally(() => {
          if (!current) return;
          setBattleScoreLoading(false);
        });
    } else {
      setBattleScore(0);
      setBattleRank(null);
      setBattleScoreLoading(false);
    }
    return () => { current = false; };
  }, [retryKey, userId, getDashboardSnapshot, getBattleAnalytics, resumeVersion, user]);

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
            battleScore={battleScore}
            // ✅ FIX: Keep the chart loading until BOTH the snapshot and battle score are ready
            comparisonLoading={snapshot.loading || battleScoreLoading}
            comparisonError={snapshot.error}
            retryComparison={retry}
          />
        </div>
        <div className="lg:col-start-2 lg:row-start-2 lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col">
          <DashboardLeaderboard
            entries={snapshot.entries.slice(0, 5)}
            mine={snapshot.rank}
            battleScore={battleScore}
            battleRank={battleRank}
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