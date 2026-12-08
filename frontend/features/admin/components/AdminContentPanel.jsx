"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";

const REVIEW_STATUSES = [
    { value: "verified", label: "Approve" },
    { value: "rejected", label: "Reject" },
    { value: "flagged", label: "Flag" }
];

export default function AdminContentPanel() {
    const [type, setType] = useState("mcq");
    const [subjectCode, setSubjectCode] = useState("");
    const [chapter, setChapter] = useState("");
    const [page, setPage] = useState(1);
    const [items, setItems] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [selectedIds, setSelectedIds] = useState([]);
    const [note, setNote] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadQuestions = useCallback(async (signal) => {
        setLoading(true);
        setError("");
        const params = new URLSearchParams({ type, page: String(page), limit: "20" });
        if (subjectCode.trim()) params.set("subject_code", subjectCode.trim());
        if (chapter) params.set("chapter", chapter);

        try {
            const response = await api(`/admin/content/unverified?${params}`, { signal });
            if (!Array.isArray(response.data?.items)) {
                throw new Error("Unverified content returned an invalid response.");
            }
            if (!signal.aborted) {
                setItems(response.data.items);
                setPagination(response.data.pagination || null);
                setSelectedIds([]);
            }
        } catch (requestError) {
            if (requestError.name !== "AbortError" && !signal.aborted) {
                setError(requestError.message || "Unverified questions could not be loaded.");
            }
        } finally {
            if (!signal.aborted) setLoading(false);
        }
    }, [type, page, subjectCode, chapter]);

    useEffect(() => {
        const controller = new AbortController();
        loadQuestions(controller.signal);
        return () => controller.abort();
    }, [loadQuestions]);

    const allVisibleSelected = useMemo(
        () => items.length > 0 && items.every((item) => selectedIds.includes(String(item._id))),
        [items, selectedIds]
    );

    const toggleQuestion = (id) => {
        const key = String(id);
        setSelectedIds((current) => current.includes(key)
            ? current.filter((value) => value !== key)
            : [...current, key]);
    };

    const moderate = async (status) => {
        if (!selectedIds.length || saving) return;
        const action = REVIEW_STATUSES.find((item) => item.value === status)?.label || status;
        if (!window.confirm(`${action} ${selectedIds.length} selected ${type.toUpperCase()} question(s)?`)) return;

        setSaving(true);
        setError("");
        setMessage("");
        try {
            const response = await api("/admin/content/verify", {
                method: "POST",
                body: JSON.stringify({
                    type,
                    question_ids: selectedIds,
                    status,
                    note: note.trim() || undefined
                })
            });
            setMessage(`${response.data?.modifiedCount ?? selectedIds.length} question(s) updated.`);
            setNote("");
            await loadQuestions(new AbortController().signal);
        } catch (requestError) {
            setError(requestError.message || "Question moderation failed.");
        } finally {
            setSaving(false);
        }
    };

    const totalPages = Math.max(1, pagination?.totalPages || 1);

    return (
        <section className="space-y-4">
            <header>
                <h2 className="text-xl font-semibold text-white">Content review</h2>
                <p className="mt-1 text-sm text-paper/55">Review unverified MCQ/CQ questions and apply a bulk verification decision.</p>
            </header>

            <div className="grid gap-2 rounded-2xl border border-white/10 bg-[#292a2e] p-3 sm:grid-cols-2 lg:grid-cols-[150px_minmax(0,1fr)_120px_auto]">
                <select value={type} onChange={(event) => { setType(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-white/10 bg-[#202126] px-3 text-sm text-white">
                    <option value="mcq">MCQ</option>
                    <option value="cq">CQ</option>
                </select>
                <input value={subjectCode} onChange={(event) => { setSubjectCode(event.target.value); setPage(1); }} placeholder="Subject code (optional)" className="h-10 min-w-0 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white outline-none" />
                <input type="number" min="1" value={chapter} onChange={(event) => { setChapter(event.target.value); setPage(1); }} placeholder="Chapter" className="h-10 rounded-lg border border-white/10 bg-black/20 px-3 text-sm text-white outline-none" />
                <button type="button" onClick={() => loadQuestions(new AbortController().signal)} disabled={loading} className="h-10 rounded-lg bg-indigo-200/15 px-4 text-sm font-semibold text-indigo-100 disabled:opacity-50">
                    {loading ? "Loading…" : "Refresh"}
                </button>
            </div>

            {error && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[0.06] p-3 text-sm text-rose-100">{error}</p>}
            {message && <p role="status" className="rounded-xl border border-emerald-300/15 bg-emerald-300/[0.06] p-3 text-sm text-emerald-100">{message}</p>}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#292a2e] p-3">
                <label className="inline-flex items-center gap-2 text-sm text-paper/75">
                    <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={() => setSelectedIds(allVisibleSelected ? [] : items.map((item) => String(item._id)))}
                    />
                    Select visible ({selectedIds.length})
                </label>
                <div className="flex flex-wrap gap-2">
                    {REVIEW_STATUSES.map(({ value, label }) => (
                        <button key={value} type="button" onClick={() => moderate(value)} disabled={!selectedIds.length || saving} className={`rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-40 ${
                            value === "verified" ? "border-emerald-200/20 text-emerald-100" : value === "rejected" ? "border-rose-200/20 text-rose-100" : "border-amber-200/20 text-amber-100"
                        }`}>
                            {saving ? "Saving…" : label}
                        </button>
                    ))}
                </div>
            </div>

            <label className="block text-xs text-paper/50">
                Review note (optional)
                <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder="Shared note applied to selected questions" className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#292a2e] px-3 text-sm text-white outline-none" />
            </label>

            <div className="space-y-3">
                {items.map((item) => {
                    const body = item.question || item.questions?.join("\n") || item.context || "Question text unavailable";
                    return (
                        <article key={item._id} className="rounded-2xl border border-white/10 bg-[#292a2e] p-4">
                            <div className="flex items-start gap-3">
                                <input type="checkbox" checked={selectedIds.includes(String(item._id))} onChange={() => toggleQuestion(item._id)} aria-label={`Select question ${item.question_number || item._id}`} className="mt-1" />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-paper/45">
                                        <span>{item.subject_code}</span><span>Chapter {item.chapter}</span><span>Question {item.question_number || "—"}</span><span>{new Date(item.createdAt).toLocaleString()}</span>
                                    </div>
                                    {item.context && <p className="mt-3 whitespace-pre-wrap text-sm text-paper/60">{item.context}</p>}
                                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white">{body}</p>
                                    {Array.isArray(item.options) && item.options.length > 0 && (
                                        <ol className="mt-3 list-inside list-[lower-alpha] space-y-1 text-sm text-paper/70">
                                            {item.options.map((option, index) => <li key={`${item._id}-option-${index}`}>{option}</li>)}
                                        </ol>
                                    )}
                                    {Array.isArray(item.sub_statements) && item.sub_statements.map((statement, index) => (
                                        <p key={`${item._id}-statement-${index}`} className="mt-2 text-sm text-paper/70">{statement}</p>
                                    ))}
                                    {item.verification?.note && <p className="mt-3 text-xs text-amber-100/70">Previous note: {item.verification.note}</p>}
                                </div>
                            </div>
                        </article>
                    );
                })}
                {!items.length && <div className="rounded-2xl border border-white/10 bg-[#292a2e] p-8 text-center text-sm text-paper/45">{loading ? "Loading questions…" : "No unverified questions found."}</div>}
            </div>

            <div className="flex items-center justify-between gap-3 text-xs text-paper/50">
                <span>{pagination ? `${pagination.total} questions · page ${pagination.page} of ${totalPages}` : ""}</span>
                <div className="flex gap-2">
                    <button type="button" disabled={loading || page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Previous</button>
                    <button type="button" disabled={loading || page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Next</button>
                </div>
            </div>
        </section>
    );
}
