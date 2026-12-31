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
import { useAuth } from "@/hooks/useAuth";

const AnalyticsContext = createContext(null);

const ZERO_SUBJECT_REPORT = {
  mcq: { accuracy: 0, completion_percentage: 0, completed_questions: 0, total_questions: 0, total_attempts: 0, total_right_answer: 0, chapters: [] },
  cq: { completed_chapters_count: 0, total_chapters_count: 0, completed_unique_questions: 0, total_unique_questions: 0, chapters: [] }
};
const ZERO_CQ_CHAPTER = {
  total_cqs: 0, total_unique_cqs: 0, completed_cqs_count: 0, completed_unique_cqs_count: 0, topics: []
};
const ZERO_BATTLE_ANALYTICS = {
  summary: {
    battleStats: { totalBattles: 0, wins: 0, losses: 0, draws: 0, accuracy: 0, correctAnswers: 0, answeredQuestions: 0 },
    position: 0, totalPlayers: 0, battleScore: 0, currentStreak: 0
  },
  history: []
};

export function AnalyticsProvider({ children }) {
  const { user } = useAuth();
  const [resumeVersion, setResumeVersion] = useState(0);

  useEffect(() => {
    let wasHidden = document.visibilityState === "hidden";
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") { wasHidden = true; return; }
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

  const getSubjectReport = useCallback(async (subjectCode, options = {}) => {
    if (!subjectCode) return null;
    if (!user) return ZERO_SUBJECT_REPORT;
    const { forceRefresh = false, staleWhileRevalidate = false, staleTtl = CACHE_TTL.ANALYTICS_STALE, onRevalidate = null } = options;
    const key = cacheKeys.subjectReport(subjectCode);
    return cache.fetch(key, () => api(`/academic/report?subject_code=${encodeURIComponent(subjectCode)}`).then((res) => res.data), { forceRefresh, ttl: CACHE_TTL.SUBJECT_REPORT, staleTtl, staleWhileRevalidate, onRevalidate });
  }, [user]);

  const getAcademicSummary = useCallback(async (subjectCodes, options = {}) => {
    if (!subjectCodes) return null;
    if (!user) return ZERO_SUBJECT_REPORT;
    const { forceRefresh = false, staleWhileRevalidate = false, staleTtl = CACHE_TTL.ANALYTICS_STALE, onRevalidate = null } = options;
    const key = cacheKeys.academicReport(subjectCodes);
    return cache.fetch(key, () => api(`/academic/report/summary?subject_codes=${encodeURIComponent(subjectCodes)}`).then((res) => res.data), { forceRefresh, ttl: CACHE_TTL.ACADEMIC_SUMMARY, staleTtl, staleWhileRevalidate, onRevalidate });
  }, [user]);

  // ✅ NEW: Public catalog stats for guests
  const getCatalogStats = useCallback(async (subjectCodes, options = {}) => {
    if (!subjectCodes) return null;
    const { forceRefresh = false } = options;
    const key = cacheKeys.catalogStats(subjectCodes);
    return cache.fetch(key, () => api(`/public/academic/catalog-stats?subject_codes=${encodeURIComponent(subjectCodes)}`).then((res) => res.data), { forceRefresh, ttl: CACHE_TTL.ACADEMIC_SUMMARY });
  }, []);

  const getCqChapterSummary = useCallback(async (subjectCode, chapter, options = {}) => {
    if (!subjectCode || chapter == null) return null;
    if (!user) return ZERO_CQ_CHAPTER;
    const { forceRefresh = false, staleWhileRevalidate = false, staleTtl = CACHE_TTL.ANALYTICS_STALE, onRevalidate = null } = options;
    const key = cacheKeys.cqChapterSummary(subjectCode, chapter);
    return cache.fetch(key, () => api(`/academic/cq/chapter-summary?subject_code=${encodeURIComponent(subjectCode)}&chapter=${encodeURIComponent(chapter)}`).then((res) => res.data), { forceRefresh, ttl: CACHE_TTL.CQ_CHAPTER_SUMMARY, staleTtl, staleWhileRevalidate, onRevalidate });
  }, [user]);

  const getBattleAnalytics = useCallback(async (options = {}) => {
    if (!user) return ZERO_BATTLE_ANALYTICS;
    const { forceRefresh = false, staleWhileRevalidate = false, staleTtl = CACHE_TTL.ANALYTICS_STALE, onRevalidate = null } = options;
    return cache.fetch(cacheKeys.battleAnalytics(), () => api("/battle/analytics").then((res) => res.data), { forceRefresh, ttl: CACHE_TTL.BATTLE_ANALYTICS, staleTtl, staleWhileRevalidate, onRevalidate });
  }, [user]);

const getDashboardSnapshot = useCallback(async (options = {}) => {
  const { forceRefresh = false, staleWhileRevalidate = false, staleTtl = CACHE_TTL.ANALYTICS_STALE, onRevalidate = null } = options;
  // ✅ FIX: The snapshot is user-specific (mine.currentStreak / mine.battleStats).
  // The key must include the user id, otherwise a guest-cached snapshot (mine = null)
  // was served to logged-in users within the stale grace window — streak and the
  // "তোমার ব্যাটল যাত্রা" metrics were always 0.
  const uid = String(user?._id || "guest");
  const key = `${cacheKeys.dashboardSnapshot()}?u=${uid}`;
  return cache.fetch(key, () => api("/leaderboard/dashboard").then((res) => res.data), { forceRefresh, ttl: CACHE_TTL.DASHBOARD, staleTtl, staleWhileRevalidate, onRevalidate });
}, [user]);

  const invalidateAcademic = useCallback((subjectCode = null) => {
    invalidateAcademicCache(subjectCode);
  }, []);

  const invalidateBattle = useCallback(() => {
    invalidateBattleCache();
  }, []);

  const invalidateUser = useCallback((userId = "me") => {
    invalidateUserCache(userId);
  }, []);

  const rawCache = useMemo(() => ({
    get: (key) => cache.get(key),
    getWithMeta: (key) => cache.getWithMeta(key),
    clear: () => cache.clear(),
    stats: () => cache.getStats()
  }), []);

  const value = useMemo(() => ({
    getSubjectReport,
    getAcademicSummary,
    getCatalogStats, // ✅ EXPOSED
    getCqChapterSummary,
    getBattleAnalytics,
    getDashboardSnapshot,
    invalidateAcademic,
    invalidateBattle,
    invalidateUser,
    resumeVersion,
    cache: rawCache
  }), [
    getSubjectReport,
    getAcademicSummary,
    getCatalogStats, // ✅ ADDED
    getCqChapterSummary,
    getBattleAnalytics,
    getDashboardSnapshot,
    invalidateAcademic,
    invalidateBattle,
    invalidateUser,
    resumeVersion,
    rawCache
  ]);

  return <AnalyticsContext.Provider value={value}>{children}</AnalyticsContext.Provider>;
}

export function useAnalytics() {
  const context = useContext(AnalyticsContext);
  if (!context) throw new Error("useAnalytics must be used inside <AnalyticsProvider>");
  return context;
}