"use client";
import { useEffect, useState } from "react";
import { getAcademicLevelConfig } from "../services/academicLevelApi";
import { useAuth } from "@/hooks/useAuth";

// Safe fallback thresholds (matches academicLevel.test.js defaults)
const FALLBACK_THRESHOLDS = {
  ROOKIE: 0,
  VIPER: 10,
  WOLF: 50,
  DRAGON: 100,
  IMMORTAL: 120
};

export function useAcademicLevelConfig(user) {
  // ✅ FIX: Use the actual current authenticated user from AuthProvider,
  // not the `user` prop (which could be a leaderboard entry or public profile).
  const { user: currentUser } = useAuth();
  
  const [state, setState] = useState({ thresholds: null, loading: true, error: null });
  
  useEffect(() => {
    let active = true;
    
    // ✅ GUEST FIX: Only fetch config if the CURRENT viewer is authenticated.
    // The `user` prop may be a leaderboard entry (truthy) but that doesn't mean
    // the viewer is logged in.
    if (!currentUser) {
      setState({ thresholds: FALLBACK_THRESHOLDS, loading: false, error: null });
      return () => { active = false; };
    }
    
    getAcademicLevelConfig()
      .then(({ thresholds }) => {
        if (active) setState({ thresholds, loading: false, error: null });
      })
      .catch((error) => {
        if (active) {
          // ✅ RESILIENCE: If API fails (e.g., 401 token expiry),
          // fall back to defaults instead of breaking the UI.
          setState({ thresholds: FALLBACK_THRESHOLDS, loading: false, error });
        }
      });
    
    return () => { active = false; };
  }, [currentUser?._id]); // ✅ Depend on current user's ID, not the prop
  
  return state;
}