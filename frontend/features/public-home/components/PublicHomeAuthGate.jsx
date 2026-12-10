"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useAuth } from "@/hooks/useAuth";

/**
 * Auth gate for the public home page.
 * 
 * Shows a branded splash while auth resolves:
 * - If authenticated: keeps splash visible during redirect to /dashboard
 * - If not authenticated: fades out splash to reveal public content
 * 
 * This prevents authenticated users from seeing a flash of the public home
 * before being redirected to their dashboard.
 */
export default function PublicHomeAuthGate({ children }) {
    const { user, ready } = useAuth();
    const router = useRouter();
    const [splashVisible, setSplashVisible] = useState(true);

    useEffect(() => {
        if (!ready) return;

        if (user) {
            // Authenticated — redirect to dashboard.
            // Keep splash visible during redirect to avoid flashing public content.
            router.replace("/dashboard");
        } else {
            // Not authenticated — fade out splash to reveal public content.
            const fadeTimer = window.setTimeout(() => setSplashVisible(false), 80);
            return () => window.clearTimeout(fadeTimer);
        }
    }, [ready, user, router]);

    // Once splash is hidden and user is not authenticated, render children directly.
    if (!splashVisible && ready && !user) {
        return <>{children}</>;
    }

    return (
        <>
            {/* Splash overlay — covers the viewport while auth resolves or during redirect. */}
            <div
                className={`fixed inset-0 z-[100] grid place-items-center bg-[#202020] transition-opacity duration-300 ${splashVisible ? "opacity-100" : "pointer-events-none opacity-0"
                    }`}
            >
                <div className="flex flex-col items-center gap-5 text-center">
                    <span className="relative grid h-16 w-16 place-items-center overflow-hidden rounded-2xl shadow-lg shadow-lime-300/10">
                        <Image
                            src="/logo.webp"
                            alt=""
                            aria-hidden="true"
                            width={780}
                            height={756}
                            sizes="64px"
                            className="absolute left-1/2 top-1/2 h-[180%] w-[180%] max-w-none -translate-x-1/2 -translate-y-1/2 object-cover"
                            priority
                        />
                    </span>
                    {(!ready || user) && (
                        <span
                            aria-hidden="true"
                            className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-sky-400"
                        />
                    )}
                    <p className="text-sm text-paper/60">
                        {!ready
                            ? "আপনার পড়ার জায়গা প্রস্তুত হচ্ছে…"
                            : user
                                ? "আপনাকে নিয়ে যাওয়া হচ্ছে…"
                                : "Khelba"}
                    </p>
                </div>
            </div>
            {/* Public content — always rendered (for SEO), but hidden behind splash. */}
            {children}
        </>
    );
}