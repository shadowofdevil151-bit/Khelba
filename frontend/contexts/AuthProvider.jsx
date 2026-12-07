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

        // Session restoration is an auth boundary.
        // Clear cached user-specific data before restoring any account.
        cache.clear();

        setReady(false);
        setAuthUnavailable(false);

        const run = (async () => {
            try {
                const session = await authApi.refresh();
                tokenStore.set(session.accessToken);
                setUser(normalizeUser(session.user));
                setAuthUnavailable(false);
            } catch (error) {
                tokenStore.clear();
                setUser(null);

                if (error.status === 409) {
                    await new Promise((resolve) => setTimeout(resolve, 120));

                    try {
                        const retry = await authApi.refresh();
                        tokenStore.set(retry.accessToken);
                        setUser(normalizeUser(retry.user));
                        setAuthUnavailable(false);
                        return;
                    } catch (retryError) {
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

        // Do not allow previous-user cached data after login.
        cache.clear();

        tokenStore.set(body.data.accessToken);
        setUser(normalizeUser(body.data.userProfile));
        setAuthUnavailable(false);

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
    };

    const googleLogin = () => {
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