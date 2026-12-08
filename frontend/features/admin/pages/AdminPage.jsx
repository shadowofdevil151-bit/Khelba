"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, BookOpenCheck, ClipboardList, Crown, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import AdminAuditPanel from "../components/AdminAuditPanel";
import AdminContentPanel from "../components/AdminContentPanel";
import AdminOperationsPanel from "../components/AdminOperationsPanel";
import AdminUsersPanel from "../components/AdminUsersPanel";
import ArchitectBadgeManager from "../components/ArchitectBadgeManager";

const tabs = [
    { id: "users", label: "Users", icon: Users },
    { id: "badges", label: "Badge management", icon: Crown },
    { id: "content", label: "Content review", icon: BookOpenCheck },
    { id: "operations", label: "Operations", icon: Activity },
    { id: "audit", label: "Audit logs", icon: ClipboardList }
];

export default function AdminPage() {
    const { user } = useAuth();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState("badges");
    const isAdmin = user?.role === "ADMIN";

    useEffect(() => {
        if (user && !isAdmin) router.replace("/dashboard");
    }, [user, isAdmin, router]);

    if (!isAdmin) return null;

    return (
        <div className="mx-auto max-w-5xl space-y-6 pb-24 text-paper">
            <header>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200/70">Restricted tools</p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight">Admin</h1>
                <p className="mt-2 text-sm text-paper/60">Administrative tools for authorized accounts.</p>
            </header>

            <nav aria-label="Admin tools" className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
                {tabs.map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        type="button"
                        aria-current={activeTab === id ? "page" : undefined}
                        onClick={() => setActiveTab(id)}
                        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                            activeTab === id
                                ? "border-indigo-200/25 bg-indigo-200/10 text-indigo-100"
                                : "border-white/10 bg-white/[0.03] text-paper/65 hover:bg-white/[0.07]"
                        }`}
                    >
                        <Icon size={16} />
                        {label}
                    </button>
                ))}
            </nav>

            {activeTab === "users" && <AdminUsersPanel adminUserId={user._id} />}
            {activeTab === "badges" && <ArchitectBadgeManager />}
            {activeTab === "content" && <AdminContentPanel />}
            {activeTab === "operations" && <AdminOperationsPanel />}
            {activeTab === "audit" && <AdminAuditPanel />}
        </div>
    );
}
