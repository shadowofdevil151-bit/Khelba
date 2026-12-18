// components/HomeGate.jsx
"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import LoadingState from "@/components/LoadingState";

export default function HomeGate() {
    const { ready } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!ready) return;

        // ✅ FIX: Always redirect to dashboard for both logged-in users and guests
        router.replace("/dashboard");
    }, [ready, router]);

    return (
        <div className="grid min-h-screen place-items-center px-4">
            <LoadingState
                title="Khelba"
                detail="আপনার পড়ার জায়গা প্রস্তুত হচ্ছে…"
                className="w-full max-w-md"
            />
        </div>
    );
}