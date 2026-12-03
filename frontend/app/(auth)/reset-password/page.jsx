
import { Suspense } from "react";
import ResetPasswordPage from "@/features/auth/pages/ResetPasswordPage";

export default function Page() {
    return (
        <Suspense
            fallback={
                <main className="grid min-h-[100dvh] place-items-center bg-[#202020] px-5">
                    <span
                        aria-hidden="true"
                        className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-sky-400"
                    />
                </main>
            }
        >
            <ResetPasswordPage />
        </Suspense>
    );
}
