import { useEffect, useState } from "react";
import { useAnalytics } from "@/contexts/AnalyticsProvider";
import { cache, cacheKeys } from "@/lib/cache";

export default function useBattleAnalytics(phase) {
  const { getBattleAnalytics, invalidateBattle, resumeVersion, cache: analyticsCache } = useAnalytics();
  const [battleAnalytics, setBattleAnalytics] = useState(null);
  const [battleAnalyticsLoading, setBattleAnalyticsLoading] = useState(phase === "idle");
  // ✅ FIX: Use empty string instead of space
  const [battleAnalyticsError, setBattleAnalyticsError] = useState("");
  const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0);

  useEffect(() => {
    if (phase !== "idle" && phase !== "finished") return undefined;
    let isCurrent = true;
    const cacheKey = cacheKeys.battleAnalytics();
    const cachedMeta = analyticsCache.getWithMeta(cacheKey);

    if (cachedMeta && cachedMeta.data) {
      setBattleAnalytics(cachedMeta.data);
      setBattleAnalyticsError("");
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