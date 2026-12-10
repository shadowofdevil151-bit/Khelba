"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Crown, LoaderCircle, RefreshCw, Search, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { api } from "@/lib/api";
import { getPlayerBadgeInfo } from "@/features/badges/aura/auraTypes";

const ARCHITECT_SLUG = "Architect";

function badgeName(user) {
    const badge = getPlayerBadgeInfo(user).badge;
    if (!badge) return "No active badge";
    return ({
        architect: "Architect",
        king: "King",
        killer: "Butcher",
        deadEye: "DeadEye",
        titan: "Titan"
    })[badge] || badge;
}

export default function ArchitectBadgeManager() {
    const [badgeState, setBadgeState] = useState(null);
    const [loadingBadgeState, setLoadingBadgeState] = useState(true);
    const [badgeStateError, setBadgeStateError] = useState("");
    const [query, setQuery] = useState("");
    const [users, setUsers] = useState([]);
    const [searching, setSearching] = useState(false);
    const [searchError, setSearchError] = useState("");
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedBadge, setSelectedBadge] = useState(null);
    const [selectedBadgeLoaded, setSelectedBadgeLoaded] = useState(false);
    const [loadingSelectedBadge, setLoadingSelectedBadge] = useState(false);
    const [replacementId, setReplacementId] = useState("");
    const [confirmation, setConfirmation] = useState(null);
    const [saving, setSaving] = useState(false);
    const [actionError, setActionError] = useState("");
    const [success, setSuccess] = useState("");
    const [forceEvaluation, setForceEvaluation] = useState(false);
    const [evaluating, setEvaluating] = useState(false);
    const [evaluationResult, setEvaluationResult] = useState(null);
    const [evaluationError, setEvaluationError] = useState("");
    const searchControllerRef = useRef(null);
    const searchSequenceRef = useRef(0);
    const badgeRequestSequenceRef = useRef(0);

    const loadBadgeState = useCallback(async () => {
        setLoadingBadgeState(true);
        setBadgeStateError("");
        try {
            const response = await api("/badges/champions");
            if (!Array.isArray(response.data)) {
                throw new Error("Badge data returned an invalid response.");
            }
            const architect = response.data.find((item) => item.badgeSlug === ARCHITECT_SLUG);
            if (!architect || !Number.isInteger(architect.maxHolders) || architect.maxHolders < 1) {
                throw new Error("The Architect badge configuration is unavailable.");
            }
            setBadgeState({
                ...architect,
                holders: Array.isArray(architect.holders) ? architect.holders : []
            });
            return architect;
        } catch (error) {
            setBadgeStateError(error.message || "Architect badge data could not be loaded.");
            return null;
        } finally {
            setLoadingBadgeState(false);
        }
    }, []);

    useEffect(() => {
        loadBadgeState();
    }, [loadBadgeState]);

    useEffect(() => {
        const search = query.trim();
        const requestSequence = ++searchSequenceRef.current;
        searchControllerRef.current?.abort();
        setSearchError("");

        if (search.length < 2) {
            setUsers([]);
            setSearching(false);
            return undefined;
        }

        const controller = new AbortController();
        searchControllerRef.current = controller;
        const timer = setTimeout(async () => {
            setSearching(true);
            try {
                const response = await api(
                    `/admin/users?${new URLSearchParams({ search, status: "ACTIVE", limit: "10" })}`,
                    { signal: controller.signal }
                );
                const results = response.data?.users;
                if (!Array.isArray(results)) {
                    throw new Error("The user search returned an invalid response.");
                }
                if (!controller.signal.aborted && requestSequence === searchSequenceRef.current) {
                    setUsers(results);
                }
            } catch (error) {
                if (error.name !== "AbortError" && !controller.signal.aborted) {
                    setSearchError(error.message || "User search failed.");
                }
            } finally {
                if (!controller.signal.aborted && requestSequence === searchSequenceRef.current) {
                    setSearching(false);
                }
            }
        }, 300);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    const selectUser = async (target) => {
        const requestSequence = ++badgeRequestSequenceRef.current;
        setSelectedUser(target);
        setSelectedBadge(null);
        setSelectedBadgeLoaded(false);
        setConfirmation(null);
        setReplacementId("");
        setActionError("");
        setSuccess("");
        setLoadingSelectedBadge(true);
        try {
            const response = await api(`/users/${encodeURIComponent(target._id)}/profile`);
            if (requestSequence === badgeRequestSequenceRef.current) {
                setSelectedBadge(response.data);
                setSelectedBadgeLoaded(true);
            }
        } catch (error) {
            if (requestSequence === badgeRequestSequenceRef.current) {
                setActionError(error.message || "Could not verify the selected user's current badge.");
            }
        } finally {
            if (requestSequence === badgeRequestSequenceRef.current) {
                setLoadingSelectedBadge(false);
            }
        }
    };

    const activeHolders = badgeState?.holders.filter((holder) => holder?.user && holder.userId) || [];
    const selectedId = String(selectedUser?._id || "");
    const alreadyArchitect = activeHolders.some((holder) => String(holder.userId) === selectedId);
    const capacityReached = activeHolders.length >= (badgeState?.maxHolders || 1);
    const replacementHolder = activeHolders.find((holder) => String(holder.userId) === replacementId);

    const requestAssignment = () => {
        if (!selectedUser || !badgeState || alreadyArchitect || loadingSelectedBadge || !selectedBadgeLoaded) return;
        if (capacityReached && !replacementHolder) {
            setActionError("Choose which current Architect holder should be replaced.");
            return;
        }

        const currentIds = activeHolders.map((holder) => String(holder.userId));
        const nextIds = capacityReached
            ? currentIds.filter((id) => id !== replacementId)
            : currentIds;
        nextIds.push(selectedId);
        setActionError("");
        setConfirmation({ userIds: nextIds, replacing: replacementHolder?.user || null });
    };

    const assignArchitect = async () => {
        if (!confirmation || saving) return;
        setSaving(true);
        setActionError("");
        setSuccess("");
        try {
            await api(`/admin/badges/${encodeURIComponent(ARCHITECT_SLUG)}`, {
                method: "PUT",
                body: JSON.stringify({
                    userIds: confirmation.userIds,
                    maxHolders: badgeState.maxHolders
                })
            });
            setConfirmation(null);
            setSelectedUser(null);
            setSelectedBadge(null);
            setSelectedBadgeLoaded(false);
            setQuery("");
            setUsers([]);
            setSuccess("Architect badge assignment updated.");
            await loadBadgeState();
        } catch (error) {
            const refreshedState = await loadBadgeState();
            const assignmentMayHaveSucceeded = refreshedState?.holders?.some(
                (holder) => String(holder.userId) === selectedId
            );
            if (assignmentMayHaveSucceeded) {
                setConfirmation(null);
                setSelectedUser(null);
                setSelectedBadge(null);
                setSelectedBadgeLoaded(false);
                setQuery("");
                setUsers([]);
                setSuccess("Architect badge assignment is active.");
            } else {
                setActionError(error.message || "Architect badge could not be assigned.");
            }
        } finally {
            setSaving(false);
        }
    };

    const removeArchitect = async (holder) => {
        const holderId = String(holder.userId);
        const holderName = holder.user.username || holder.user.name || holderId;
        if (saving || !window.confirm(`Remove the Architect badge from ${holderName}?`)) return;

        setSaving(true);
        setActionError("");
        setSuccess("");
        try {
            const response = await api(
                `/admin/badges/${encodeURIComponent(ARCHITECT_SLUG)}/holders/${encodeURIComponent(holderId)}`,
                { method: "DELETE" }
            );
            setSuccess(response.data?.removed
                ? `Architect badge removed from ${holderName}.`
                : `${holderName} no longer holds the Architect badge.`);
            if (selectedId === holderId) {
                setSelectedUser(null);
                setSelectedBadge(null);
                setSelectedBadgeLoaded(false);
            }
            await loadBadgeState();
        } catch (error) {
            const refreshedState = await loadBadgeState();
            const stillAssigned = refreshedState?.holders?.some(
                (current) => String(current.userId) === holderId
            );
            if (refreshedState && !stillAssigned) {
                setSuccess(`Architect badge removed from ${holderName}.`);
            } else {
                setActionError(error.message || "Architect badge could not be removed.");
            }
        } finally {
            setSaving(false);
        }
    };

    const runEvaluation = async () => {
        const warning = forceEvaluation
            ? "Force a badge evaluation now? This may reassign all automatic competitive badges."
            : "Run badge evaluation now? This may assign automatic competitive badges.";
        if (evaluating || !window.confirm(warning)) return;
        setEvaluating(true);
        setEvaluationError("");
        setEvaluationResult(null);
        try {
            const response = await api("/admin/badges/evaluate", {
                method: "POST",
                body: JSON.stringify({ force: forceEvaluation })
            });
            setEvaluationResult(response.data);
        } catch (error) {
            setEvaluationError(error.message || "Badge evaluation could not be started.");
        } finally {
            setEvaluating(false);
        }
    };

    return (
        <section className="space-y-5">
            <header className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-200/20 bg-amber-200/10 text-amber-100">
                        <Crown size={19} />
                    </span>
                    <div>
                        <h2 className="text-xl font-semibold text-white">Architect badge</h2>
                        <p className="mt-1 text-sm leading-6 text-paper/60">
                            Assign, remove, or replace holders. Up to five users can hold Architect; all changes are recorded.
                        </p>
                    </div>
                </div>
            </header>

            {badgeStateError && (
                <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-300/20 bg-rose-300/[0.07] p-3 text-sm text-rose-100">
                    <span>{badgeStateError}</span>
                    <button type="button" onClick={loadBadgeState} disabled={loadingBadgeState} className="shrink-0 font-semibold underline">
                        Retry
                    </button>
                </div>
            )}

            {loadingBadgeState ? (
                <div className="flex items-center gap-2 rounded-xl border border-white/10 p-4 text-sm text-paper/60">
                    <LoaderCircle size={16} className="animate-spin" /> Loading current holders…
                </div>
            ) : badgeState && (
                <section aria-label="Current Architect holders" className="rounded-2xl border border-white/10 bg-[#292a2e] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold text-white">Current holders</h3>
                        <span className="text-xs text-paper/50">{activeHolders.length} / {badgeState.maxHolders}</span>
                    </div>
                    {activeHolders.length ? (
                        <ul className="mt-3 divide-y divide-white/[0.07]">
                            {activeHolders.map((holder) => (
                                <li key={holder.userId} className="flex items-center justify-between gap-3 py-3">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <ShieldCheck size={16} className="shrink-0 text-amber-200" />
                                        <span className="truncate text-sm text-paper">{holder.user.username || holder.user.name || holder.userId}</span>
                                        <span className="truncate text-xs text-paper/40">{holder.userId}</span>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-3">
                                        <span className="hidden text-xs text-amber-100/70 sm:inline">Architect</span>
                                        <button
                                            type="button"
                                            onClick={() => removeArchitect(holder)}
                                            disabled={saving || loadingBadgeState}
                                            aria-label={`Remove Architect badge from ${holder.user.username || holder.user.name || holder.userId}`}
                                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-200/15 px-2.5 text-xs font-medium text-rose-100/80 hover:bg-rose-200/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {saving ? <LoaderCircle size={13} className="animate-spin" /> : <Trash2 size={13} />}
                                            Remove
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-3 text-sm text-paper/50">No active Architect holder.</p>
                    )}
                    {badgeState.holders.some((holder) => !holder?.user) && (
                        <p className="mt-3 text-xs text-amber-100/70">
                            One or more stored holder records have no active user. They will be omitted when you save a new holder list.
                        </p>
                    )}
                </section>
            )}

            <section className="rounded-2xl border border-white/10 bg-[#292a2e] p-4">
                <label htmlFor="admin-user-search" className="mb-2 block text-sm font-medium text-paper/80">
                    Find an active user by username or email
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3">
                    <Search size={16} className="shrink-0 text-paper/40" />
                    <input
                        id="admin-user-search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Type at least 2 characters"
                        autoComplete="off"
                        className="h-11 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-paper/35"
                    />
                    {searching && <LoaderCircle size={16} className="animate-spin text-paper/50" />}
                </div>
                {searchError && <p role="alert" className="mt-2 text-xs text-rose-200">{searchError}</p>}
                {users.length > 0 && (
                    <ul className="mt-3 divide-y divide-white/[0.07]">
                        {users.map((target) => (
                            <li key={target._id}>
                                <button
                                    type="button"
                                    onClick={() => selectUser(target)}
                                    className={`flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left hover:bg-white/[0.04] ${
                                        selectedId === String(target._id) ? "bg-indigo-300/[0.08]" : ""
                                    }`}
                                >
                                    <UserRound size={17} className="shrink-0 text-paper/45" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-medium text-white">{target.username || "Unnamed user"}</span>
                                        <span className="block truncate text-xs text-paper/45">{target.email}</span>
                                    </span>
                                    <span className="text-xs text-paper/45">{target.role}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                {query.trim().length >= 2 && !searching && !searchError && users.length === 0 && (
                    <p className="mt-3 text-sm text-paper/45">No active users found.</p>
                )}
            </section>

            {selectedUser && (
                <section className="space-y-3 rounded-2xl border border-indigo-200/15 bg-indigo-200/[0.04] p-4">
                    <div>
                        <p className="text-xs text-paper/45">Selected user</p>
                        <p className="mt-1 font-semibold text-white">{selectedUser.username || selectedUser.email}</p>
                        <p className="text-xs text-paper/50">{selectedUser.email}</p>
                        <p className="mt-2 text-sm text-paper/70">
                            Current badge: {loadingSelectedBadge
                                ? "Checking…"
                                : selectedBadgeLoaded
                                    ? badgeName(selectedBadge)
                                    : "Could not verify"}
                        </p>
                    </div>

                    {alreadyArchitect ? (
                        <p className="rounded-lg border border-emerald-300/15 bg-emerald-300/[0.06] p-3 text-sm text-emerald-100">
                            This user already holds the Architect badge.
                        </p>
                    ) : capacityReached && (
                        <label className="block text-sm text-paper/75">
                            Replace current holder
                            <select
                                value={replacementId}
                                onChange={(event) => setReplacementId(event.target.value)}
                                className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-[#202126] px-3 text-sm text-white"
                            >
                                <option value="">Choose a holder</option>
                                {activeHolders.map((holder) => (
                                    <option key={holder.userId} value={holder.userId}>
                                        {holder.user.username || holder.user.name || holder.userId}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}

                    {!alreadyArchitect && (
                        <button
                            type="button"
                            onClick={requestAssignment}
                            disabled={saving || loadingSelectedBadge || !selectedBadgeLoaded || loadingBadgeState || Boolean(badgeStateError)}
                            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-amber-200/15 px-4 py-2 text-sm font-semibold text-amber-100 hover:bg-amber-200/25 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Crown size={16} /> Assign Architect
                        </button>
                    )}
                </section>
            )}

            {confirmation && (
                <section role="alertdialog" aria-label="Confirm badge assignment" className="space-y-3 rounded-2xl border border-amber-200/20 bg-amber-200/[0.06] p-4">
                    <div className="flex items-start gap-2 text-sm text-amber-50">
                        <AlertTriangle size={17} className="mt-0.5 shrink-0" />
                        <div>
                            <p className="font-semibold">Confirm Architect assignment</p>
                            <p className="mt-1 leading-6 text-amber-50/75">
                                {confirmation.replacing
                                    ? `${confirmation.replacing.username || confirmation.replacing.name || "The selected current holder"} will lose Architect. `
                                    : ""}
                                {badgeName(selectedBadge) !== "No active badge" && badgeName(selectedBadge) !== "Architect"
                                    ? `The selected user currently has ${badgeName(selectedBadge)}; Architect has higher priority and the server will remove that competitive badge assignment. `
                                    : ""}
                                This updates the complete Architect holder list.
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={assignArchitect}
                            disabled={saving}
                            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-amber-200/20 px-4 py-2 text-sm font-semibold text-amber-50 hover:bg-amber-200/30 disabled:opacity-50"
                        >
                            {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} />}
                            {saving ? "Saving…" : "Confirm assignment"}
                        </button>
                        <button
                            type="button"
                            onClick={() => setConfirmation(null)}
                            disabled={saving}
                            className="min-h-10 rounded-xl border border-white/10 px-4 py-2 text-sm text-paper/70 hover:bg-white/[0.05] disabled:opacity-50"
                        >
                            Cancel
                        </button>
                    </div>
                </section>
            )}

            {actionError && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[0.06] p-3 text-sm text-rose-100">{actionError}</p>}
            {success && <p role="status" className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.06] p-3 text-sm text-emerald-100">{success}</p>}

            <section className="space-y-3 rounded-2xl border border-white/10 bg-[#292a2e] p-4">
                <div>
                    <h3 className="font-semibold text-white">Automatic badge evaluation</h3>
                    <p className="mt-1 text-xs leading-5 text-paper/50">Evaluates competitive badges. Architect is manually managed and is not changed by daily evaluation.</p>
                </div>
                <label className="flex items-start gap-2 text-xs text-paper/65">
                    <input type="checkbox" checked={forceEvaluation} onChange={(event) => setForceEvaluation(event.target.checked)} />
                    Force re-evaluation even if today’s evaluation already ran
                </label>
                <button type="button" onClick={runEvaluation} disabled={evaluating} className="inline-flex items-center gap-2 rounded-lg border border-amber-200/20 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-200/[0.06] disabled:opacity-50">
                    <RefreshCw size={14} className={evaluating ? "animate-spin" : ""} />
                    {evaluating ? "Evaluating…" : "Run evaluation"}
                </button>
                {evaluationError && <p role="alert" className="text-xs text-rose-200">{evaluationError}</p>}
                {evaluationResult && <pre role="status" className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-black/20 p-3 text-[11px] text-paper/60">{JSON.stringify(evaluationResult, null, 2)}</pre>}
            </section>
        </section>
    );
}
