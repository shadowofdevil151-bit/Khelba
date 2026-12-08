"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Radio, RefreshCw, Swords } from "lucide-react";
import { api } from "@/lib/api";
import DatabaseHealthPage from "../pages/DatabaseHealthPage";

const cardClass = "rounded-2xl border border-white/10 bg-[#292a2e] p-4";

function pretty(value) {
    return JSON.stringify(value ?? null, null, 2);
}

function playerLabel(player) {
    if (typeof player === "string") return player;
    return player?.username || player?.name || player?.userId || player?._id || "Unknown player";
}

function SystemHealthPanel() {
    const [health, setHealth] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadHealth = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await api("/admin/system/health");
            setHealth(response.data);
        } catch (requestError) {
            setError(requestError.message || "System health could not be loaded.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadHealth();
    }, [loadHealth]);

    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold text-white">System health</h2>
                    <p className="mt-1 text-xs text-paper/45">Node, Redis, BullMQ and MongoDB metrics.</p>
                </div>
                <button type="button" onClick={loadHealth} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-paper/70 disabled:opacity-40">
                    <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
                </button>
            </div>
            {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[0.06] p-3 text-sm text-rose-100">{error}</p>}
            {health ? (
                <div className="grid gap-3 lg:grid-cols-2">
                    {Object.entries(health).map(([name, value]) => (
                        <details key={name} open={name === "node"} className={cardClass}>
                            <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold capitalize text-white">
                                <Activity size={16} className={value?.status === "error" ? "text-rose-200" : "text-emerald-200"} />
                                {name} <span className="text-xs font-normal text-paper/45">{value?.status || ""}</span>
                            </summary>
                            <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-black/20 p-3 text-[11px] leading-5 text-paper/65">{pretty(value)}</pre>
                        </details>
                    ))}
                </div>
            ) : <p className="text-sm text-paper/45">{loading ? "Loading system metrics…" : "No system metrics available."}</p>}
        </section>
    );
}

function ActiveBattlesPanel() {
    const [battles, setBattles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [pendingId, setPendingId] = useState("");
    const [message, setMessage] = useState("");

    const loadBattles = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        setError("");
        try {
            const response = await api("/admin/battles/active");
            if (!Array.isArray(response.data)) throw new Error("Active battles returned an invalid response.");
            setBattles(response.data);
        } catch (requestError) {
            setError(requestError.message || "Active battles could not be loaded.");
        } finally {
            if (!silent) setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadBattles();
        const timer = setInterval(() => loadBattles(true), 30000);
        return () => clearInterval(timer);
    }, [loadBattles]);

    const cancelBattle = async (battle) => {
        const id = String(battle?.battleId || "");
        if (!id || pendingId) return;
        if (!window.confirm(`Force-cancel battle ${id}? Players will be removed from this battle and their locks will be cleared.`)) return;
        setPendingId(id);
        setMessage("");
        setError("");
        try {
            const response = await api(`/admin/battles/${encodeURIComponent(id)}/cancel`, {
                method: "POST",
                body: JSON.stringify({})
            });
            setMessage(response.data?.cancelled ? `Battle ${id} was cancelled.` : response.data?.reason || "Battle was not cancelled.");
            await loadBattles(true);
        } catch (requestError) {
            setError(requestError.message || "Battle could not be cancelled.");
        } finally {
            setPendingId("");
        }
    };

    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold text-white">Active battles</h2>
                    <p className="mt-1 text-xs text-paper/45">Refreshes every 30 seconds. Force-cancel releases player battle locks.</p>
                </div>
                <button type="button" onClick={() => loadBattles()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-paper/70 disabled:opacity-40">
                    <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
                </button>
            </div>
            {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[0.06] p-3 text-sm text-rose-100">{error}</p>}
            {message && <p role="status" className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.06] p-3 text-sm text-emerald-100">{message}</p>}
            <div className="space-y-2">
                {battles.map((battle) => (
                    <article key={battle.battleId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#292a2e] p-3">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-white">
                                <Swords size={15} className="text-indigo-200" />
                                <span className="break-all">{battle.battleId}</span>
                                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-paper/60">{battle.phase}</span>
                            </div>
                            <p className="mt-1 text-xs text-paper/50">
                                {(battle.players || []).map(playerLabel).join(" vs ") || "Players unavailable"}
                                {battle.isBot ? " · bot" : ""}
                                {battle.isFriendBattle ? " · friend battle" : ""}
                            </p>
                            <p className="mt-1 text-[10px] text-paper/35">Question {Number(battle.currentIndex ?? 0) + 1} of {battle.totalQuestions ?? "?"}</p>
                        </div>
                        <button type="button" onClick={() => cancelBattle(battle)} disabled={pendingId === String(battle.battleId)} className="rounded-lg border border-rose-200/20 px-3 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-200/[0.06] disabled:opacity-50">
                            {pendingId === String(battle.battleId) ? "Cancelling…" : "Force cancel"}
                        </button>
                    </article>
                ))}
                {!battles.length && <p className="rounded-xl border border-white/10 bg-[#292a2e] p-4 text-sm text-paper/45">{loading ? "Loading active battles…" : "No active battles."}</p>}
            </div>
        </section>
    );
}

function AnnouncementPanel() {
    const [message, setMessage] = useState("");
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);

    const broadcast = async (event) => {
        event.preventDefault();
        const text = message.trim();
        if (!text || sending) return;
        if (!window.confirm("Broadcast this announcement to connected users across battle, chat, and notifications?")) return;
        setSending(true);
        setError("");
        setResult(null);
        try {
            const response = await api("/admin/announcements/broadcast", {
                method: "POST",
                body: JSON.stringify({ message: text })
            });
            setResult(response.data);
            setMessage("");
        } catch (requestError) {
            setError(requestError.message || "Announcement could not be sent.");
        } finally {
            setSending(false);
        }
    };

    return (
        <section className="space-y-3">
            <div>
                <h2 className="text-lg font-semibold text-white">Live announcement</h2>
                <p className="mt-1 text-xs text-paper/45">Broadcasts to connected users in the battle, chat, and notification namespaces; it is not a persistent notification.</p>
            </div>
            <form onSubmit={broadcast} className="space-y-2 rounded-2xl border border-white/10 bg-[#292a2e] p-4">
                <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} required rows={3} placeholder="Write an announcement (up to 500 characters)" className="w-full resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none focus:border-indigo-200/30" />
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-paper/40">{message.length} / 500</span>
                    <button type="submit" disabled={!message.trim() || sending} className="inline-flex items-center gap-2 rounded-lg bg-indigo-200/15 px-4 py-2 text-sm font-semibold text-indigo-100 disabled:opacity-40">
                        <Radio size={15} /> {sending ? "Broadcasting…" : "Broadcast"}
                    </button>
                </div>
            </form>
            {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[0.06] p-3 text-sm text-rose-100">{error}</p>}
            {result && <div role="status" className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.06] p-3 text-xs text-emerald-100">
                Delivery result: {Object.entries(result).map(([namespace, status]) => `${namespace}: ${status}`).join(" · ")}
            </div>}
        </section>
    );
}

export default function AdminOperationsPanel() {
    return (
        <section className="space-y-8">
            <header>
                <h2 className="text-xl font-semibold text-white">Operations</h2>
                <p className="mt-1 text-sm text-paper/55">Monitor system dependencies and manage live operations.</p>
            </header>
            <SystemHealthPanel />
            <div className="border-t border-white/10 pt-6">
                <DatabaseHealthPage />
            </div>
            <div className="border-t border-white/10 pt-6">
                <ActiveBattlesPanel />
            </div>
            <div className="border-t border-white/10 pt-6">
                <AnnouncementPanel />
            </div>
        </section>
    );
}
