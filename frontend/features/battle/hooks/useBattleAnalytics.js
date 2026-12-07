import { useEffect, useState } from "react";
import { useAnalytics } from "@/contexts/AnalyticsProvider";
import { cache, cacheKeys } from "@/lib/cache";

/**
 * Battle analytics hook — now with synchronous cache checks and SWR.
 * 
 * Data is cached for 90 seconds (set in AnalyticsProvider).
 * Cache is invalidated explicitly after a battle finishes (in BattlePage).
 * 
 * @param {string} phase - Current battle phase
 */
export default function useBattleAnalytics(phase) {
  const { getBattleAnalytics, invalidateBattle, resumeVersion, cache: analyticsCache } = useAnalytics();
  const [battleAnalytics, setBattleAnalytics] = useState(null);
  const [battleAnalyticsLoading, setBattleAnalyticsLoading] = useState(phase === "idle");
  const [battleAnalyticsError, setBattleAnalyticsError] = useState("");
  const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0);

  useEffect(() => {
    if (phase !== "idle" && phase !== "finished") return undefined;
    let isCurrent = true;

    const cacheKey = cacheKeys.battleAnalytics();
    
    // ✅ SYNCHRONOUS CACHE CHECK: If we have fresh data, render instantly
    const cachedMeta = analyticsCache.getWithMeta(cacheKey);
    if (cachedMeta && cachedMeta.data) {
      setBattleAnalytics(cachedMeta.data);
      setBattleAnalyticsError("");
      
      // If data is stale, trigger background revalidation
      if (cachedMeta.isStale) {
        getBattleAnalytics({
          staleWhileRevalidate: true,
          onRevalidate: (freshData) => {
            if (isCurrent) setBattleAnalytics(freshData);
          }
        }).catch(() => {
          // Silently fail background revalidation
        });
      }
      
      setBattleAnalyticsLoading(false);
      return () => { isCurrent = false; };
    }

    // No cache or expired - show loading and fetch
    setBattleAnalyticsLoading(true);
    setBattleAnalyticsError("");

    getBattleAnalytics()
      .then((data) => {
        if (isCurrent) setBattleAnalytics(data);
      })
      .catch((requestError) => {
        if (isCurrent) setBattleAnalyticsError(requestError.message || "ব্যাটল পরিসংখ্যান লোড করা যায়নি।");
      })
      .finally(() => {
        if (isCurrent) setBattleAnalyticsLoading(false);
      });

    return () => { isCurrent = false; };
  }, [phase, analyticsRefreshKey, resumeVersion, getBattleAnalytics, analyticsCache]);

  const handleRefresh = () => {
    invalidateBattle();
    setAnalyticsRefreshKey((key) => key + 1);
  };

  return {
    analyticsRefreshKey,
    battleAnalytics,
    battleAnalyticsError,
    battleAnalyticsLoading,
    setAnalyticsRefreshKey: handleRefresh
  };
}