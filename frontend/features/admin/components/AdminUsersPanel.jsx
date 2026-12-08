"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

const USER_STATUSES = ["ACTIVE", "RESTRICTED", "BANNED"];

function confirmAction(message) {
    return typeof window !== "undefined" && window.confirm(message);
}

export default function AdminUsersPanel({ adminUserId }) {
    const [query, setQuery] = useState("");
    const [role, setRole] = useState("");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [users, setUsers] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [loading, setLoading] = useState(true);
    const [pageError, setPageError] = useState("");
    const [pendingUserId, setPendingUserId] = useState("");
    const [selectedUserId, setSelectedUserId] = useState("");
    const [support, setSupport] = useState(null);
    const [supportLoading, setSupportLoading] = useState(false);
    const [supportError, setSupportError] = useState("");
    const [actionMessage, setActionMessage] = useState("");
    const supportRequestRef = useRef(0);

    const loadUsers = useCallback(async (signal) => {
        setLoading(true);
        setPageError("");
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        if (query.trim()) params.set("search", query.trim());
        if (role) params.set("role", role);
        if (status) params.set("status", status);

        try {
            const response = await api(`/admin/users?${params}`, { signal });
            if (!Array.isArray(response.data?.users)) {
                throw new Error("User list returned an invalid response.");
            }
            if (!signal.aborted) {
                setUsers(response.data.users);
                setPagination(response.data.pagination || null);
            }
        } catch (error) {
            if (error.name !== "AbortError" && !signal.aborted) {
                setPageError(error.message || "Users could not be loaded.");
            }
        } finally {
            if (!signal.aborted) setLoading(false);
        }
    }, [page, query, role, status]);

    useEffect(() => {
        const controller = new AbortController();
        loadUsers(controller.signal);
        return () => controller.abort();
    }, [loadUsers]);

    const updateUser = async (target, field, value) => {
        if (!target?._id || pendingUserId) return;
        const isSelf = String(target._id) === String(adminUserId);
        if (isSelf) return;

        const oldValue = target[field];
        if (oldValue === value) return;
        const warning = field === "status" && value === "BANNED"
            ? `Ban ${target.username}? This will revoke their active sessions.`
            : field === "status" && value === "RESTRICTED"
                ? `Restrict ${target.username}?`
                : `Change ${target.username}'s ${field} from ${oldValue} to ${value}?`;
        if (!confirmAction(warning)) return;

        setPendingUserId(String(target._id));
        setActionMessage("");
        setPageError("");
        try {
            await api(`/admin/users/${encodeURIComponent(target._id)}/${field}`, {
                method: "PATCH",
                body: JSON.stringify({ [field]: value })
            });
            setActionMessage(`${target.username}'s ${field} was updated.`);
            await loadUsers(new AbortController().signal);
        } catch (error) {
            setPageError(error.message || `Could not update user ${field}.`);
        } finally {
            setPendingUserId("");
        }
    };

    const loadSupport = async (target) => {
        const requestId = ++supportRequestRef.current;
        setSelectedUserId(String(target._id));
        setSupport(null);
        setSupportError("");
        setSupportLoading(true);
        try {
            const response = await api(`/admin/users/${encodeURIComponent(target._id)}/support`);
            if (requestId === supportRequestRef.current) setSupport(response.data);
        } catch (error) {
            if (requestId === supportRequestRef.current) {
                setSupportError(error.message || "Support details could not be loaded.");
            }
        } finally {
            if (requestId === supportRequestRef.current) setSupportLoading(false);
        }
    };

    const clearBattleLock = async () => {
        const target = support?.user;
        if (!target?._id || pendingUserId) return;
        if (!confirmAction(`Clear battle and matchmaking locks for ${target.username}?`)) return;

        setPendingUserId(String(target._id));
        setSupportError("");
        setActionMessage("");
        try {
            const response = await api(`/admin/battles/users/${encodeURIComponent(target._id)}/clear-lock`, {
                method: "POST",
                body: JSON.stringify({})
            });
            setActionMessage(`Cleared ${response.data?.clearedKeys ?? 0} Redis lock keys for ${target.username}.`);
        } catch (error) {
            setSupportError(error.message || "Battle lock could not be cleared.");
        } finally {
            setPendingUserId("");
        }
    };

    const totalPages = Math.max(1, pagination?.totalPages || 1);

    return (
        <section className="space-y-4">
            <header>
                <h2 className="text-xl font-semibold text-white">User management</h2>
                <p className="mt-1 text-sm text-paper/55">Search accounts, manage roles/statuses, inspect support details, and clear stuck battle locks.</p>
            </header>

            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    setPage(1);
                }}
                className="grid gap-2 rounded-2xl border border-white/10 bg-[#292a2e] p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_150px_160px_auto]"
            >
                <input
                    value={query}
                    onChange={(event) => { setQuery(event.target.value); setPage(1); }}
                    placeholder="Username or email prefix"
                    className="h-10 min-w-0 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white outline-none focus:border-indigo-200/30"
                />
                <select value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-white/10 bg-[#202126] px-3 text-sm text-white">
                    <option value="">All roles</option>
                    <option value="MEMBER">Member</option>
                    <option value="ADMIN">Admin</option>
                </select>
                <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-white/10 bg-[#202126] px-3 text-sm text-white">
                    <option value="">All statuses</option>
                    {USER_STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
                <button type="submit" className="h-10 rounded-lg bg-indigo-200/15 px-4 text-sm font-semibold text-indigo-100 hover:bg-indigo-200/25">Apply filters</button>
            </form>

            {pageError && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[0.06] p-3 text-sm text-rose-100">{pageError}</p>}
            {actionMessage && <p role="status" className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.06] p-3 text-sm text-emerald-100">{actionMessage}</p>}

            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#292a2e]">
                <table className="w-full min-w-[780px] text-left text-sm">
                    <thead className="border-b border-white/10 text-xs uppercase text-paper/45">
                        <tr>
                            <th className="px-4 py-3">Account</th>
                            <th className="px-4 py-3">Role</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Tier</th>
                            <th className="px-4 py-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                        {users.map((target) => {
                            const isSelf = String(target._id) === String(adminUserId);
                            const busy = pendingUserId === String(target._id);
                            return (
                                <tr key={target._id}>
                                    <td className="px-4 py-3">
                                        <span className="block font-medium text-white">{target.username}</span>
                                        <span className="block text-xs text-paper/45">{target.email}</span>
                                        <span className="block font-mono text-[10px] text-paper/30">{target._id}</span>
                                    </td>
                                    <td className="px-4 py-3 text-paper/70">{target.role}</td>
                                    <td className="px-4 py-3">
                                        <select
                                            aria-label={`Set ${target.username} status`}
                                            value={target.status}
                                            disabled={isSelf || busy || (target.role === "ADMIN" && target.status === "ACTIVE")}
                                            onChange={(event) => updateUser(target, "status", event.target.value)}
                                            className="h-9 rounded-lg border border-white/10 bg-[#202126] px-2 text-xs text-white disabled:opacity-40"
                                        >
                                            {USER_STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
                                        </select>
                                    </td>
                                    <td className="px-4 py-3 text-paper/70">{target.tier}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap gap-2">
                                            <button type="button" onClick={() => updateUser(target, "role", target.role === "ADMIN" ? "MEMBER" : "ADMIN")} disabled={isSelf || busy} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-paper/75 hover:bg-white/[0.05] disabled:opacity-40">
                                                {target.role === "ADMIN" ? "Demote" : "Promote"}
                                            </button>
                                            <button type="button" onClick={() => loadSupport(target)} disabled={busy} className="rounded-lg border border-indigo-200/15 px-2.5 py-1.5 text-xs text-indigo-100 hover:bg-indigo-200/[0.06]">
                                                Support details
                                            </button>
                                        </div>
                                        {isSelf && <span className="mt-1 block text-[10px] text-paper/40">Own role/status locked</span>}
                                    </td>
                                </tr>
                            );
                        })}
                        {!users.length && (
                            <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-paper/45">{loading ? "Loading users…" : "No users match these filters."}</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs text-paper/50">
                <span>{pagination ? `${pagination.total} users · page ${pagination.page} of ${totalPages}` : ""}</span>
                <div className="flex gap-2">
                    <button type="button" disabled={loading || page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Previous</button>
                    <button type="button" disabled={loading || page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Next</button>
                </div>
            </div>

            {(supportLoading || supportError || support) && (
                <section className="space-y-3 rounded-2xl border border-white/10 bg-[#292a2e] p-4">
                    <div className="flex items-center justify-between gap-3">
                        <h3 className="font-semibold text-white">Support details</h3>
                        <button type="button" onClick={() => { supportRequestRef.current += 1; setSupport(null); setSupportError(""); setSelectedUserId(""); setSupportLoading(false); }} className="text-xs text-paper/50 hover:text-white">Close</button>
                    </div>
                    {supportLoading && <p className="text-sm text-paper/50">Loading support data…</p>}
                    {supportError && <p role="alert" className="text-sm text-rose-200">{supportError}</p>}
                    {support && (
                        <>
                            <dl className="grid gap-2 text-xs sm:grid-cols-2">
                                <div><dt className="text-paper/40">User</dt><dd className="mt-1 text-paper/80">{support.user?.username} · {support.user?.email}</dd></div>
                                <div><dt className="text-paper/40">Role / status / tier</dt><dd className="mt-1 text-paper/80">{support.user?.role} / {support.user?.status} / {support.user?.tier}</dd></div>
                                <div><dt className="text-paper/40">Education</dt><dd className="mt-1 text-paper/80">{support.user?.profile?.education_level || "—"} · {support.user?.profile?.education_stream || "—"}</dd></div>
                                <div><dt className="text-paper/40">Badge</dt><dd className="mt-1 text-paper/80">{support.badges?.code || "None"}</dd></div>
                            </dl>
                            <details className="rounded-lg border border-white/[0.07] p-3">
                                <summary className="cursor-pointer text-xs text-paper/60">Battle report</summary>
                                <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words text-[11px] text-paper/55">{JSON.stringify(support.battleReport, null, 2)}</pre>
                            </details>
                            <div>
                                <h4 className="mb-2 text-xs font-semibold text-paper/70">Recent battles</h4>
                                {support.recentBattles?.length ? (
                                    <ul className="space-y-1 text-xs text-paper/55">
                                        {support.recentBattles.map((battle) => (
                                            <li key={battle.battleId} className="flex flex-wrap justify-between gap-2 rounded-lg bg-black/15 px-3 py-2">
                                                <span>{battle.battleId} · {battle.subject_code} · chapter {battle.chapter}</span>
                                                <span>{battle.winner ? `Winner ${battle.winner}` : "No winner"} · {battle.finalizedAt ? new Date(battle.finalizedAt).toLocaleString() : "—"}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : <p className="text-xs text-paper/45">No recent battles.</p>}
                            </div>
                            <button type="button" onClick={clearBattleLock} disabled={pendingUserId === selectedUserId} className="rounded-lg border border-amber-200/20 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-200/[0.06] disabled:opacity-50">
                                {pendingUserId === selectedUserId ? "Clearing…" : "Clear battle/matchmaking locks"}
                            </button>
                        </>
                    )}
                </section>
            )}
        </section>
    );
}
