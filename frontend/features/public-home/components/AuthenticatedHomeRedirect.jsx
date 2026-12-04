"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

export default function AuthenticatedHomeRedirect() {
    const { user, ready } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (ready && user) router.replace("/dashboard");
    }, [ready, user, router]);

    return null;
}
