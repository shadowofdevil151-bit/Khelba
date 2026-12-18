import { Suspense } from "react";
import AppShell from "@/components/AppShell";
import LoadingState from "@/components/LoadingState";

export default function Layout({ children }) {
    return (
        <AppShell>
            <Suspense fallback={<LoadingState title="লোড হচ্ছে…" detail="একটু অপেক্ষা করুন…" />}>
                {children}
            </Suspense>
        </AppShell>
    );
}