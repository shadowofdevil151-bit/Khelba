"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Database, RefreshCw, ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";

const databaseLabels = {
    main: "Main database",
    mcq: "MCQ database",
    cq: "CQ database"
};

const statusStyles = {
    connected: "border-emerald-300/20 bg-emerald-300/[0.08] text-emerald-200",
    not_configured: "border-slate-300/15 bg-slate-300/[0.06] text-slate-300",
    connecting: "border-amber-300/20 bg-amber-300/[0.08] text-amber-200",
    disconnecting: "border-amber-300/20 bg-amber-300/[0.08] text-amber-200",
    disconnected: "border-rose-300/20 bg-rose-300/[0.08] text-rose-200"
};

const formatDate = (value) => {
    if (!value) return "Not connected yet";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString();
};

export default function DatabaseHealthPage() {
    const { user } = useAuth();
    const [databases, setDatabases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pageError, setPageError] = useState("");
    const [retrying, setRetrying] = useState("");
    const [retryErrors, setRetryErrors] = useState({});
    const [lastUpdated, setLastUpdated] = useState(null);

    const loadHealth = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const response = await api("/admin/system/databases");
            setDatabases(response.data?.databases || []);
            setPageError("");
            setLastUpdated(new Date());
        } catch (error) {
            setPageError(error.message || "Database health could not be loaded.");
        } finally {
            if (!silent) setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (user?.role !== "ADMIN") return undefined;
        loadHealth();
        const timer = setInterval(() => loadHealth(true), 30000);
        return () => clearInterval(timer);
    }, [user?.role, loadHealth]);

    const retryDatabase = async (name) => {
        setRetrying(name);
        setRetryErrors((current) => ({ ...current, [name]: "" }));
        try {
            await api(`/admin/system/databases/${name}/retry`, {
                method: "POST",
                body: JSON.stringify({})
            });
        } catch (error) {
            const failedStatus = error.body?.data;
            if (failedStatus?.name) {
                setDatabases((current) => current.map((database) =>
                    database.name === name ? failedStatus : database
                ));
            }
            setRetryErrors((current) => ({
                ...current,
                [name]: error.message || "Connection retry failed."
            }));
        } finally {
            await loadHealth(true);
            setRetrying("");
        }
    };

    if (user?.role !== "ADMIN") {
        return <section className="mx-auto max-w-3xl rounded-3xl border border-rose-200/15 bg-rose-200/[0.05] p-6 text-paper">
            <div className="flex items-start gap-3">
                <ShieldAlert className="mt-1 shrink-0 text-rose-200" size={22}/>
                <div>
                    <h1 className="text-xl font-semibold">Admin access required</h1>
                    <p className="mt-2 text-sm text-paper/60">This page is available to administrators only.</p>
                </div>
            </div>
        </section>;
    }

    return <main className="mx-auto max-w-5xl space-y-6 pb-24 text-paper">
        <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200/70">System operations</p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight">Database health</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-paper/60">
                    Monitor the three MongoDB connections. Disconnected databases retry automatically; you can also trigger a retry here.
                </p>
            </div>
            <button
                type="button"
                onClick={() => loadHealth()}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-paper/80 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
            >
                <RefreshCw size={16} className={loading ? "animate-spin" : ""}/>
                Refresh status
            </button>
        </header>

        {pageError && <div role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-300/20 bg-rose-300/[0.07] px-4 py-3 text-sm text-rose-100">
            <AlertTriangle size={17} className="shrink-0"/>
            <span>{pageError}</span>
        </div>}

        <section aria-label="MongoDB connection status" className="grid gap-4 md:grid-cols-3">
            {databases.map((database) => {
                const connected = database.status === "connected";
                const notConfigured = database.status === "not_configured";
                const statusStyle = statusStyles[database.status] || statusStyles.disconnected;
                const busy = retrying === database.name;
                return <article key={database.name} className="rounded-3xl border border-white/[0.09] bg-[#292a2e] p-5 shadow-[0_16px_50px_rgba(0,0,0,.18)]">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <span className="grid h-11 w-11 place-items-center rounded-2xl border border-indigo-200/10 bg-indigo-300/[0.08] text-indigo-100">
                                <Database size={20}/>
                            </span>
                            <div>
                                <h2 className="font-semibold">{databaseLabels[database.name] || database.name}</h2>
                                <p className="mt-1 text-xs text-paper/45">Connection state: {database.readyState || "unknown"}</p>
                            </div>
                        </div>
                        {connected
                            ? <CheckCircle2 className="mt-1 shrink-0 text-emerald-200" size={20}/>
                            : <AlertTriangle className={`mt-1 shrink-0 ${notConfigured ? "text-slate-400" : "text-amber-200"}`} size={20}/>}
                    </div>

                    <div className={`mt-5 inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusStyle}`}>
                        {database.status?.replaceAll("_", " ") || "unknown"}
                    </div>

                    <dl className="mt-5 space-y-2 text-xs">
                        <div className="flex justify-between gap-3">
                            <dt className="text-paper/45">Last connected</dt>
                            <dd className="text-right text-paper/75">{formatDate(database.lastConnectedAt)}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                            <dt className="text-paper/45">Connection attempts</dt>
                            <dd className="text-paper/75">{database.attempts ?? 0}</dd>
                        </div>
                    </dl>

                    {database.lastError && <p className="mt-4 rounded-lg bg-rose-300/[0.05] px-3 py-2 text-xs text-rose-100/80">Latest error: {database.lastError}</p>}

                    {notConfigured
                        ? <p className="mt-5 rounded-xl bg-white/[0.035] p-3 text-xs leading-5 text-paper/55">No separate URI is configured; this feature uses the main database.</p>
                        : <button
                            type="button"
                            onClick={() => retryDatabase(database.name)}
                            disabled={busy}
                            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-300/15 px-4 py-2.5 text-sm font-semibold text-indigo-100 transition hover:bg-indigo-300/25 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <RefreshCw size={15} className={busy ? "animate-spin" : ""}/>
                            {busy ? "Retrying connection…" : "Retry connection"}
                        </button>}
                    {retryErrors[database.name] && <p role="alert" className="mt-3 text-xs leading-5 text-rose-200">{retryErrors[database.name]}</p>}
                </article>;
            })}
            {!databases.length && <div className="md:col-span-3 rounded-3xl border border-white/[0.09] bg-[#292a2e] p-6 text-sm text-paper/55">
                {loading ? "Checking database connections…" : "No database connection status is available."}
            </div>}
        </section>

        <p className="text-right text-xs text-paper/40">
            {lastUpdated ? `Last checked ${lastUpdated.toLocaleTimeString()}` : "Health status refreshes every 30 seconds."}
        </p>
    </main>;
}
