"use client";

import { Suspense } from "react";
import { useSelectedLayoutSegments } from "next/navigation";
import BattlePage from "@/features/battle/pages/BattlePage";

function BattleShell() {
    const [view, param] = useSelectedLayoutSegments();
    if (view && view !== "chapters" && view !== "match") return null;
    const value = param ? decodeURIComponent(param) : null;
    return (
        <BattlePage
            routeView={view || "hub"}
            routeSubjectCode={view === "chapters" ? value : null}
            routeBattleId={view === "match" ? value : null}
        />
    );
}

export default function BattleLayout({ children }) {
    return (
        <Suspense>
            <BattleShell />
            {children}
        </Suspense>
    );
}