"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  cache,
  cacheKeys,
  CACHE_TTL,
  invalidateAcademicCache,
  invalidateBattleCache,
  invalidateUserCache
} from "@/lib/cache";
import { api } from "@/lib/api";

const AnalyticsContext = createContext(null);

export function AnalyticsProvider({ children }) {
  const [resumeVersion, setResumeVersion] = useState(0);

  useEffect(() => {
    let wasHidden = document.visibilityState === "hidden";
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        wasHidden = true;
        return;
      }
      if (!wasHidden) return;
      wasHidden = false;
      setResumeVersion((version) => version + 1);
    };
    const handlePageShow = (event) => {
      if (!event.persisted) return;
      wasHidden = false;
      setResumeVersion((version) => version + 1);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleVisibilityChange);
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleVisibilityChange);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  /**
   * Get subject report with optional SWR (Stale-While-Revalidate).
   * If cache has fresh data, returns instantly.
   * If cache has stale data and staleWhileRevalidate=true, returns stale data instantly
   * and revalidates in background, calling onRevalidate when fresh data arrives.
   */
  const getSubjectReport = useCallback(async (subjectCode, options = {}) => {
    if (!subjectCode) return null;
    const {
      forceRefresh = false,
      staleWhileRevalidate = false,
      staleTtl = CACHE_TTL.ANALYTICS_STALE,
      onRevalidate = null
    } = options;
    const key = cacheKeys.subjectReport(subjectCode);

    return cache.fetch(
      key,
      () => api(`/academic/report?subject_code=${encodeURIComponent(subjectCode)}`).then((res) => res.data),
      {
        forceRefresh,
        ttl: CACHE_TTL.SUBJECT_REPORT,
        staleTtl,
        staleWhileRevalidate,
        onRevalidate
      }
    );
  }, []);

  /**
   * Get academic summary with optional SWR.
   */
  const getAcademicSummary = useCallback(async (subjectCodes, options = {}) => {
    if (!subjectCodes) return null;
    const {
      forceRefresh = false,
      staleWhileRevalidate = false,
      staleTtl = CACHE_TTL.ANALYTICS_STALE,
      onRevalidate = null
    } = options;
    const key = cacheKeys.academicReport(subjectCodes);

    return cache.fetch(
      key,
      () => api(`/academic/report/summary?subject_codes=${encodeURIComponent(subjectCodes)}`).then((res) => res.data),
      {
        forceRefresh,
        ttl: CACHE_TTL.ACADEMIC_SUMMARY,
        staleTtl,
        staleWhileRevalidate,
        onRevalidate
      }
    );
  }, []);

  /**
   * Get CQ chapter summary with optional SWR.
   */
  const getCqChapterSummary = useCallback(async (subjectCode, chapter, options = {}) => {
    if (!subjectCode || chapter == null) return null;
    const {
      forceRefresh = false,
      staleWhileRevalidate = false,
      staleTtl = CACHE_TTL.ANALYTICS_STALE,
      onRevalidate = null
    } = options;
    const key = cacheKeys.cqChapterSummary(subjectCode, chapter);

    return cache.fetch(
      key,
      () => api(`/academic/cq/chapter-summary?subject_code=${encodeURIComponent(subjectCode)}&chapter=${encodeURIComponent(chapter)}`).then((res) => res.data),
      {
        forceRefresh,
        ttl: CACHE_TTL.CQ_CHAPTER_SUMMARY,
        staleTtl,
        staleWhileRevalidate,
        onRevalidate
      }
    );
  }, []);

  const getBattleAnalytics = useCallback(async (options = {}) => {
    const {
      forceRefresh = false,
      staleWhileRevalidate = false,
      staleTtl = CACHE_TTL.ANALYTICS_STALE,
      onRevalidate = null
    } = options;
    return cache.fetch(
      cacheKeys.battleAnalytics(),
      () => api("/battle/analytics").then((res) => res.data),
      {
        forceRefresh,
        ttl: CACHE_TTL.BATTLE_ANALYTICS,
        staleTtl,
        staleWhileRevalidate,
        onRevalidate
      }
    );
  }, []);

  const getDashboardSnapshot = useCallback(async (options = {}) => {
    const {
      forceRefresh = false,
      staleWhileRevalidate = false,
      staleTtl = CACHE_TTL.ANALYTICS_STALE,
      onRevalidate = null
    } = options;
    return cache.fetch(
      cacheKeys.dashboardSnapshot(),
      () => api("/leaderboard/dashboard").then((res) => res.data),
      {
        forceRefresh,
        ttl: CACHE_TTL.DASHBOARD,
        staleTtl,
        staleWhileRevalidate,
        onRevalidate
      }
    );
  }, []);

  const invalidateAcademic = useCallback((subjectCode = null) => {
    invalidateAcademicCache(subjectCode);
  }, []);

  const invalidateBattle = useCallback(() => {
    invalidateBattleCache();
  }, []);

  const invalidateUser = useCallback((userId = "me") => {
    invalidateUserCache(userId);
  }, []);

  const rawCache = useMemo(
    () => ({
      get: (key) => cache.get(key),
      getWithMeta: (key) => cache.getWithMeta(key),
      clear: () => cache.clear(),
      stats: () => cache.getStats()
    }),
    []
  );

  const value = useMemo(
    () => ({
      getSubjectReport,
      getAcademicSummary,
      getCqChapterSummary,
      getBattleAnalytics,
      getDashboardSnapshot,
      invalidateAcademic,
      invalidateBattle,
      invalidateUser,
      resumeVersion,
      cache: rawCache
    }),
    [
      getSubjectReport,
      getAcademicSummary,
      getCqChapterSummary,
      getBattleAnalytics,
      getDashboardSnapshot,
      invalidateAcademic,
      invalidateBattle,
      invalidateUser,
      resumeVersion,
      rawCache
    ]
  );

  return (
    <AnalyticsContext.Provider value={value}>
      {children}
    </AnalyticsContext.Provider>
  );
}

export function useAnalytics() {
  const context = useContext(AnalyticsContext);
  if (!context) {
    throw new Error("useAnalytics must be used inside <AnalyticsProvider>");
  }
  return context;
}