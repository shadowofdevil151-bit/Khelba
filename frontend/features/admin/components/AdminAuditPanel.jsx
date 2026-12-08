"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

function toIsoDate(value) {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export default function AdminAuditPanel() {
    const [filters, setFilters] = useState({ action: "", adminId: "", targetUserId: "", startDate: "", endDate: "" });
    const [appliedFilters, setAppliedFilters] = useState(filters);
    const [page, setPage] = useState(1);
    const [logs, setLogs] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadLogs = useCallback(async (signal) => {
        setLoading(true);
        setError("");
        const params = new URLSearchParams({ page: String(page), limit: "50" });
        for (const [key, value] of Object.entries(appliedFilters)) {
            if (!value) continue;
            if (key === "startDate" || key === "endDate") {
                const normalized = toIsoDate(value);
                if (normalized) params.set(key, normalized);
            } else {
                params.set(key, value.trim());
            }
        }

        try {
            const response = await api(`/admin/audit-logs?${params}`, { signal });
            if (!Array.isArray(response.data?.logs)) {
                throw new Error("Audit log response is invalid.");
            }
            if (!signal.aborted) {
                setLogs(response.data.logs);
                setPagination(response.data.pagination || null);
            }
        } catch (requestError) {
            if (requestError.name !== "AbortError" && !signal.aborted) {
                setError(requestError.message || "Audit logs could not be loaded.");
            }
        } finally {
            if (!signal.aborted) setLoading(false);
        }
    }, [page, appliedFilters]);

    useEffect(() => {
        const controller = new AbortController();
        loadLogs(controller.signal);
        return () => controller.abort();
    }, [loadLogs]);

    const applyFilters = (event) => {
        event.preventDefault();
        const start = filters.startDate ? new Date(filters.startDate) : null;
        const end = filters.endDate ? new Date(filters.endDate) : null;
        if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) {
            setError("Enter valid date and time values.");
            return;
        }
        if (start && end && start > end) {
            setError("Start date must be earlier than end date.");
            return;
        }
        setPage(1);
        setAppliedFilters({ ...filters });
    };

    const totalPages = Math.max(1, pagination?.totalPages || 1);
    const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));

    return (
        <section className="space-y-4">
            <header>
                <h2 className="text-xl font-semibold text-white">Audit logs</h2>
                <p className="mt-1 text-sm text-paper/55">Review recorded admin actions. Results are newest first.</p>
            </header>

            <form onSubmit={applyFilters} className="grid gap-2 rounded-2xl border border-white/10 bg-[#292a2e] p-3 sm:grid-cols-2 lg:grid-cols-3">
                <input value={filters.action} onChange={(event) => updateFilter("action", event.target.value)} placeholder="Action name" className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white outline-none" />
                <input value={filters.adminId} onChange={(event) => updateFilter("adminId", event.target.value)} placeholder="Admin user ID (optional)" className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white outline-none" />
                <input value={filters.targetUserId} onChange={(event) => updateFilter("targetUserId", event.target.value)} placeholder="Target user ID (optional)" className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white outline-none" />
                <label className="text-xs text-paper/45">From<input type="datetime-local" value={filters.startDate} onChange={(event) => updateFilter("startDate", event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#202126] px-2 text-sm text-white" /></label>
                <label className="text-xs text-paper/45">To<input type="datetime-local" value={filters.endDate} onChange={(event) => updateFilter("endDate", event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#202126] px-2 text-sm text-white" /></label>
                <button type="submit" className="self-end rounded-lg bg-indigo-200/15 px-4 py-2.5 text-sm font-semibold text-indigo-100 hover:bg-indigo-200/25">Apply filters</button>
            </form>

            {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[0.06] p-3 text-sm text-rose-100">{error}</p>}

            <div className="space-y-2">
                {logs.map((log) => (
                    <details key={log._id} className="rounded-xl border border-white/10 bg-[#292a2e] p-3">
                        <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 text-sm">
                            <span className="font-semibold text-white">{log.action}</span>
                            <span className="text-xs text-paper/45">{log.adminId?.username || "Unknown admin"} → {log.targetUserId?.username || "System"} · {log.createdAt ? new Date(log.createdAt).toLocaleString() : "—"}</span>
                        </summary>
                        <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                            <div><dt className="text-paper/40">Admin ID</dt><dd className="mt-1 break-all text-paper/65">{log.adminId?._id || "—"}</dd></div>
                            <div><dt className="text-paper/40">Target ID</dt><dd className="mt-1 break-all text-paper/65">{log.targetUserId?._id || "—"}</dd></div>
                            <div><dt className="text-paper/40">IP address</dt><dd className="mt-1 text-paper/65">{log.ipAddress || "—"}</dd></div>
                            <div><dt className="text-paper/40">User agent</dt><dd className="mt-1 break-words text-paper/65">{log.userAgent || "—"}</dd></div>
                        </dl>
                        <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-black/20 p-3 text-[11px] leading-5 text-paper/65">{JSON.stringify(log.metadata ?? {}, null, 2)}</pre>
                    </details>
                ))}
                {!logs.length && <div className="rounded-2xl border border-white/10 bg-[#292a2e] p-8 text-center text-sm text-paper/45">{loading ? "Loading audit logs…" : "No audit entries match these filters."}</div>}
            </div>

            <div className="flex items-center justify-between gap-3 text-xs text-paper/50">
                <span>{pagination ? `${pagination.total} entries · page ${pagination.page} of ${totalPages}` : ""}</span>
                <div className="flex gap-2">
                    <button type="button" disabled={loading || page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Previous</button>
                    <button type="button" disabled={loading || page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Next</button>
                </div>
            </div>
        </section>
    );
}
