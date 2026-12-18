"use client";
import { useCallback } from "react";
import { useAuth } from "./useAuth";

/**
 * Hook to intercept actions that require authentication.
 * If the user is logged in, it executes the callback.
 * If not, it triggers the global AuthGateModal.
 */
export function useRequireAuth() {
    const { user } = useAuth();

    const requireAuth = useCallback(
        (callback, options = {}) => {
            if (user) {
                // User is authenticated, execute the action
                if (typeof callback === "function") callback();
                return true;
            }

            // User is not authenticated -> Trigger the global login modal
            const message = options.message || "এই ফিচার ব্যবহার করতে লগ ইন করুন।";

            // Store current path to redirect back after login
            if (typeof window !== "undefined") {
                const currentPath = window.location.pathname + window.location.search;
                sessionStorage.setItem("auth:next", currentPath);
            }

            // Dispatch event to open the modal
            window.dispatchEvent(
                new CustomEvent("auth:require-login", {
                    detail: { message }
                })
            );

            return false;
        },
        [user]
    );

    return requireAuth;
}