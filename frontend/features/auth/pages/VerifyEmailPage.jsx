"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, CircleAlert, Mail, LoaderCircle } from "lucide-react";
import { api, tokenStore } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

export default function VerifyEmailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const prefilledEmail = searchParams.get("email") || "";
  const { setUser } = useAuth();

  // Verification state
  const [status, setStatus] = useState(token ? "verifying" : "pending");
  const [message, setMessage] = useState(
    token
      ? "ইমেইল যাচাই করা হচ্ছে…"
      : "আপনার ইমেইলে একটি যাচাইকরণ লিংক পাঠানো হয়েছে। দয়া করে ইমেইল চেক করুন।"
  );

  // Resend state
  const [resendEmail, setResendEmail] = useState(prefilledEmail);
  const [resendStatus, setResendStatus] = useState("idle"); // idle | sending | sent | error
  const [resendMessage, setResendMessage] = useState("");

  // Verify email when token is present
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
          error.message || "যাচাইকরণ লিংকটি বৈধ নয় বা মেয়াদ শেষ হয়ে গেছে।"
        );
      }
    };

    verifyEmail();
    return () => { disposed = true; };
  }, [token, router, setUser]);

  const handleResend = async (e) => {
    e.preventDefault();
    if (!resendEmail.trim() || resendStatus === "sending") return;

    setResendStatus("sending");
    setResendMessage("");

    try {
      await api("/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email: resendEmail.trim() }),
      });
      setResendStatus("sent");
      setResendMessage("যাচাইকরণ লিংক আবার পাঠানো হয়েছে। আপনার ইমেইল চেক করুন।");
    } catch (error) {
      setResendStatus("error");
      setResendMessage(
        error.message || "লিংক আবার পাঠানো যায়নি। আবার চেষ্টা করুন।"
      );
    }
  };

  const success = status === "success";
  const error = status === "error";
  const pending = status === "pending";
  const showResendForm = pending || error;

  return (
    <main className="grid min-h-[100dvh] place-items-center bg-[#202020] px-5 py-10">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-[#2a2a2a] p-7 text-center shadow-md">
        {/* Icon based on state */}
        {success ? (
          <CheckCircle2 aria-hidden="true" className="mx-auto text-emerald-400" size={48} />
        ) : error ? (
          <CircleAlert aria-hidden="true" className="mx-auto text-rose-400" size={48} />
        ) : pending ? (
          <Mail aria-hidden="true" className="mx-auto text-sky-400" size={48} />
        ) : (
          <span
            aria-hidden="true"
            className="mx-auto block h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-sky-400"
          />
        )}

        <h1 className="mt-5 text-2xl font-bold text-paper">
          {success
            ? "ইমেইল যাচাই সম্পন্ন"
            : error
              ? "যাচাই লিংক বৈধ নয়"
              : pending
                ? "ইমেইল চেক করুন"
                : "ইমেইল যাচাই হচ্ছে"}
        </h1>

        <p className="mt-3 text-sm leading-6 text-paper/65">{message}</p>

        {/* Resend form — shown when pending or error */}
        {showResendForm && (
          <form onSubmit={handleResend} className="mt-6 space-y-3 text-left">
            <div>
              <label htmlFor="resend-email" className="block text-sm font-medium text-paper/80">
                ইমেইল ঠিকানা
              </label>
              <div className="relative mt-1.5">
                <Mail
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-paper/40"
                />
                <input
                  id="resend-email"
                  type="email"
                  required
                  value={resendEmail}
                  onChange={(e) => {
                    setResendEmail(e.target.value);
                    setResendMessage("");
                  }}
                  disabled={resendStatus === "sending"}
                  placeholder="আপনার ইমেইল লিখুন"
                  className="field h-[52px] w-full pl-11 pr-4 text-base disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>
            </div>

            {resendMessage && (
              <div
                role={resendStatus === "error" ? "alert" : "status"}
                className={`rounded-xl border p-3 text-sm ${
                  resendStatus === "sent"
                    ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-200"
                    : "border-rose-400/30 bg-rose-400/10 text-rose-200"
                }`}
              >
                {resendMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={resendStatus === "sending" || !resendEmail.trim()}
              className="primary flex h-[52px] w-full items-center justify-center gap-2 text-base disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resendStatus === "sending" && (
                <LoaderCircle size={18} className="animate-spin" />
              )}
              {resendStatus === "sending"
                ? "পাঠানো হচ্ছে…"
                : resendStatus === "sent"
                  ? "আবার লিংক পাঠান"
                  : "যাচাইকরণ লিংক আবার পাঠান"}
            </button>
          </form>
        )}

        {/* Action buttons */}
        {error && (
          <Link
            href="/login"
            className="ghost mt-6 block w-full text-center"
          >
            লগইন পাতায় যান
          </Link>
        )}

        {pending && (
          <div className="mt-6 space-y-3">
            <Link href="/login" className="primary block w-full text-center">
              লগইন পাতায় যান
            </Link>
            <button
              type="button"
              className="ghost w-full"
              onClick={() => router.replace("/register")}
            >
              আবার রেজিস্টার করুন
            </button>
          </div>
        )}
      </section>
    </main>
  );
}