"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { api, tokenStore } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

export default function VerifyEmailPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams.get("token");
    const { setUser } = useAuth();
    const attemptedRef = useRef(false);
    const [status, setStatus] = useState(token ? "verifying" : "error");
    const [message, setMessage] = useState(
        token ? "ইমেইল যাচাই করা হচ্ছে…" : "যাচাই লিংকটি বৈধ নয়।"
    );


    useEffect(() => {
        if (!token) return;

        let disposed = false;

        const verifyEmail = async () => {
            try {
                const body = await api(
                    `/auth/verify-email/${encodeURIComponent(token)}`,
                    { method: "POST" }
                );

                if (disposed) return;

                const accessToken = body.data?.accessToken;
                const userProfile = body.data?.userProfile;

                if (!accessToken || !userProfile) {
                    throw new Error("যাচাইয়ের সেশন তৈরি করা যায়নি।");
                }

                tokenStore.set(accessToken);

                setUser({
                    ...userProfile,
                    _id: userProfile._id || userProfile.id,
                });

                setStatus("success");
                setMessage("ইমেইল সফলভাবে যাচাই হয়েছে।");

                router.replace("/dashboard");

            } catch (error) {
                if (disposed) return;

                setStatus("error");
                setMessage(
                    error.message || "ইমেইল যাচাই করা যায়নি।"
                );
            }
        };

        verifyEmail();

        return () => {
            disposed = true;
        };
    }, [token, router, setUser]);


    const success = status === "success";
    const error = status === "error";

    return (
        <main className="grid min-h-[100dvh] place-items-center bg-[#202020] px-5 py-10">
            <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#2a2a2a] p-7 text-center shadow-md">
                {success ? (
                    <CheckCircle2 aria-hidden="true" className="mx-auto text-emerald-400" size={48} />
                ) : error ? (
                    <CircleAlert aria-hidden="true" className="mx-auto text-rose-400" size={48} />
                ) : (
                    <span aria-hidden="true" className="mx-auto block h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-sky-400" />
                )}
                <h1 className="mt-5 text-2xl font-bold text-paper">
                    {success ? "ইমেইল যাচাই সম্পন্ন" : error ? "যাচাই ব্যর্থ" : "ইমেইল যাচাই হচ্ছে"}
                </h1>
                <p className="mt-3 text-sm leading-6 text-paper/65">{message}</p>
                {error && (
                    <button type="button" className="primary mt-6 w-full" onClick={() => router.replace("/login")}>
                        লগইনে যান
                    </button>
                )}
            </section>
        </main>
    );
}
