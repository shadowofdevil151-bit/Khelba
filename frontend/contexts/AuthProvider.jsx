"use client";
import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { api, authApi, tokenStore, API_ORIGIN } from "@/lib/api";
import { cache } from "@/lib/cache";
import { auraSettingsService } from "@/features/badges/aura/auraSettingsService";

export const AuthContext = createContext(null);

const normalizeUser = (account) =>
  account
    ? { ...account, _id: account._id || account.id }
    : null;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [authUnavailable, setAuthUnavailable] = useState(false);
  const refreshRef = useRef(null);

  const restoreSession = useCallback(async () => {
    if (refreshRef.current) return refreshRef.current;

    cache.clear();
    setReady(false);
    setAuthUnavailable(false);

    const knownGuest = typeof window !== 'undefined' && sessionStorage.getItem('auth:known-guest') === '1';

    const run = (async () => {
      try {
        if (knownGuest) {
          tokenStore.clear();
          setUser(null);
          setAuthUnavailable(false);
          return;
        }

        try {
          const session = await authApi.refresh();
          tokenStore.set(session.accessToken);
          setUser(normalizeUser(session.user));
          setAuthUnavailable(false);
          if (typeof window !== 'undefined') sessionStorage.removeItem('auth:known-guest');
        } catch (error) {
          tokenStore.clear();
          setUser(null);

          if (error.status === 401 && typeof window !== 'undefined') {
            sessionStorage.setItem('auth:known-guest', '1');
          }

          if (error.status === 409) {
            await new Promise((resolve) => setTimeout(resolve, 120));
            try {
              const retry = await authApi.refresh();
              tokenStore.set(retry.accessToken);
              setUser(normalizeUser(retry.user));
              setAuthUnavailable(false);
              if (typeof window !== 'undefined') sessionStorage.removeItem('auth:known-guest');
              return;
            } catch (retryError) {
              if (retryError.status === 401 && typeof window !== 'undefined') {
                sessionStorage.setItem('auth:known-guest', '1');
              }
              setAuthUnavailable(
                retryError.status === 429 ||
                retryError.status === 409 ||
                !retryError.status ||
                retryError.status >= 500
              );
              return;
            }
          }

          setAuthUnavailable(
            error.status === 429 ||
            error.status === 409 ||
            !error.status ||
            error.status >= 500
          );
        }
      } finally {
        setReady(true);
      }
    })();

    refreshRef.current = run.finally(() => {
      refreshRef.current = null;
    });

    return refreshRef.current;
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    const handleInvalidSession = () => {
      cache.clear();
      tokenStore.clear();
      setUser(null);
      setAuthUnavailable(false);
      setReady(true);
    };

    window.addEventListener("auth:session-invalid", handleInvalidSession);
    return () => window.removeEventListener("auth:session-invalid", handleInvalidSession);
  }, []);

  const login = async (credentials) => {
    const body = await authApi.login(credentials);

    cache.clear();
    tokenStore.set(body.data.accessToken);
    setUser(normalizeUser(body.data.userProfile));
    setAuthUnavailable(false);

    if (typeof window !== 'undefined') sessionStorage.removeItem('auth:known-guest');

    const next = new URLSearchParams(window.location.search).get("next");
    if (next) sessionStorage.setItem("auth:next", next);

    return body.data;
  };

  const logout = async ({ server = true } = {}) => {
    if (server) {
      await api("/auth/logout", { method: "POST" });
    }

    cache.clear();
    tokenStore.clear();
    setUser(null);

    if (typeof window !== 'undefined') sessionStorage.setItem('auth:known-guest', '1');
  };

  const googleLogin = () => {
    // ✅ FIX: Clear the known-guest flag before redirecting to OAuth.
    // If this flag remains set, AuthProvider will skip session restoration
    // when the user returns, leaving them logged out despite a valid cookie/token.
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('auth:known-guest');
    }
    window.location.href = `${API_ORIGIN}/api/v1/auth/google`;
  };

  const updateAuraPreference = async (enabled) => {
    if (!user) return;

    setUser((prev) => ({ ...prev, auraEnabled: enabled }));

    try {
      await auraSettingsService.setAuraEnabled(enabled);
    } catch (error) {
      setUser((prev) => ({ ...prev, auraEnabled: !enabled }));
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        ready,
        authUnavailable,
        retryAuth: restoreSession,
        login,
        logout,
        googleLogin,
        updateAuraPreference
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}