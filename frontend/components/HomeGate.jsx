"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import LoadingState from "@/components/LoadingState";

export default function HomeGate() {
    const { user, ready } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!ready) return;
        router.replace(user ? "/dashboard" : "/login");
    }, [ready, user, router]);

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