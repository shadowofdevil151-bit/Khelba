import { api } from "@/lib/api";

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function createMatchRequestId() {
    return window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const SOCKET_RETRY_MS = 4000;
const SOCKET_WAIT_LIMIT_MS = 15000;

function waitForSocketConnection(socket, signal, failureRef, rejectRef) {
    if (failureRef.current) return Promise.reject(failureRef.current);
    if (socket.connected) return Promise.resolve();
    console.warn("[matchmaking] socket not connected, waiting", { active: socket.active });
    return new Promise((resolve, reject) => {
        let settled = false;
        let retryTimer = null;
        let limitTimer = null;
        const finish = (callback, value) => {
            if (settled) return;
            settled = true;
            clearInterval(retryTimer);
            clearTimeout(limitTimer);
            socket.off("connect", onConnect);
            signal.removeEventListener("abort", onAbort);
            if (rejectRef.current === rejectWaiting) rejectRef.current = null;
            callback(value);
        };
        const onConnect = () => finish(resolve);
        const onAbort = () => {
            const error = new Error("Connection wait was cancelled.");
            error.name = "AbortError";
            finish(reject, error);
        };
        const rejectWaiting = (error) => finish(reject, error);
        socket.once("connect", onConnect);
        signal.addEventListener("abort", onAbort, { once: true });
        rejectRef.current = rejectWaiting;
        if (signal.aborted) {
            onAbort();
            return;
        }
        if (!socket.active) socket.connect();
        // A socket can stay "active" without ever connecting. Restart it, like a page reload would.
        retryTimer = setInterval(() => {
            if (socket.connected) return finish(resolve);
            console.warn("[matchmaking] restarting stuck socket");
            socket.disconnect().connect();
        }, SOCKET_RETRY_MS);
        limitTimer = setTimeout(() => {
            finish(reject, new Error("সার্ভারের সাথে সংযোগ হচ্ছে না। ইন্টারনেট দেখে আবার চেষ্টা করুন।"));
        }, SOCKET_WAIT_LIMIT_MS);
    });
}

export default function useBattleMatchmaking({
    socketRef,
    selectedSubject,
    subject,
    chapter,
    setError,
    setStatus,
    setPhase,
    setBattle,
    setQuestion,
    refs,
    connectionFailureRef,
    connectionWaitRejectRef
}) {
    const {
        phaseRef,
        matchRequestRef,
        matchAbortRef,
        matchRequestIdRef,
        matchSearchIdRef,
        serverSearchStartedRef,
        cancelRequestedRef,
        cancelledRequestIdsRef,
        cancelledBattleIdsRef
    } = refs;

    const findOpponent = async (targetChapter = chapter) => {
        if (matchRequestRef.current) return;
        if (!selectedSubject || !subject) {
            setError("বিষয় এবং অধ্যায় নির্বাচন করা হয়নি। অনুগ্রহ করে আবার বেছে নিন।");
            setPhase("idle");
            return;
        }
        const socket = socketRef.current;
        if (!socket) {
            setError("অ্যারেনা প্রস্তুত করা যাচ্ছে না। একটু পর আবার চেষ্টা করুন।");
            return;
        }
        const controller = new AbortController();
        const requestId = createMatchRequestId();
        matchRequestRef.current = controller;
        matchAbortRef.current = controller;
        matchRequestIdRef.current = requestId;
        serverSearchStartedRef.current = false;
        cancelRequestedRef.current = false;
        setError("");
        setStatus("অ্যারেনা প্রস্তুত হচ্ছে…");
        setPhase("searching");

        try {
            await waitForSocketConnection(socket, controller.signal, connectionFailureRef, connectionWaitRejectRef);
            if (controller.signal.aborted) return;
            setStatus("প্রতিপক্ষ খোঁজা হচ্ছে…");
            console.info("[matchmaking] socket ready, sending /battle/start");
            const request = () => api("/battle/start", {
                method: "POST",
                body: JSON.stringify({ subject_code: subject, chapter: Number(targetChapter), request_id: requestId }),
                signal: controller.signal
            });

            let response;
            serverSearchStartedRef.current = true;
            let pendingRequest = request();

            try {
                response = await pendingRequest;
            } catch (requestError) {
                if (cancelRequestedRef.current) throw requestError;
                if (requestError.status !== 409 || !/battle socket/i.test(requestError.message)) {
                    throw requestError;
                }
                serverSearchStartedRef.current = false;
                setStatus("অ্যারেনা আবার প্রস্তুত হচ্ছে…");
                await waitForSocketConnection(socket, controller.signal, connectionFailureRef, connectionWaitRejectRef);
                if (controller.signal.aborted) return;
                serverSearchStartedRef.current = true;
                pendingRequest = request();
                response = await pendingRequest;
            }

            if (!cancelRequestedRef.current) {
                matchSearchIdRef.current = response.data?.searchId || matchSearchIdRef.current;
                setStatus(response.data?.status === "matched" ? "প্রতিপক্ষ পাওয়া গেছে। অ্যারেনা প্রস্তুত হচ্ছে…" : "প্রতিপক্ষের জন্য অপেক্ষা করছি…");
                if (response.data?.status === "matched") {
                    // If STARTING_BATTLE was missed, reconnect to get a snapshot.
                    setTimeout(() => {
                        if (phaseRef.current === "searching" && matchRequestIdRef.current === requestId) socket.disconnect().connect();
                    }, 5000);
                }
            }
        } catch (requestError) {
            if (controller.signal.aborted || requestError.name === "AbortError") return;
            if (matchRequestIdRef.current === requestId) matchRequestIdRef.current = null;
            serverSearchStartedRef.current = false;
            setStatus("");
            setError(requestError.message || "ম্যাচ শুরু করা যায়নি। আবার চেষ্টা করুন।");
            setPhase("idle");
        } finally {
            if (matchRequestRef.current === controller) matchRequestRef.current = null;
            if (matchAbortRef.current === controller) matchAbortRef.current = null;
        }
    };

    const cancelSearch = () => {
        if (phaseRef.current !== "searching" && phaseRef.current !== "starting") return;
        const requestId = matchRequestIdRef.current;
        const controller = matchRequestRef.current;
        if (requestId) cancelledRequestIdsRef.current.add(requestId);
        if (matchSearchIdRef.current) cancelledRequestIdsRef.current.add(matchSearchIdRef.current);
        cancelRequestedRef.current = true;
        controller?.abort();
        if (matchRequestRef.current === controller) matchRequestRef.current = null;
        if (matchAbortRef.current === controller) matchAbortRef.current = null;
        matchRequestIdRef.current = null;
        matchSearchIdRef.current = null;
        serverSearchStartedRef.current = false;
        setPhase("idle");
        setBattle(null);
        setQuestion(null);
        setError("");
        setStatus("");

        if (!requestId) return;
        const cancelInBackground = async () => {
            const socket = socketRef.current;
            for (let attempt = 0; attempt < 4; attempt += 1) {
                if (socket?.connected) {
                    try {
                        const result = await new Promise((resolve, reject) => {
                            socket.timeout(1200).emit("CANCEL_MATCHMAKING", { request_id: requestId }, (timeoutError, response) => {
                                if (timeoutError) reject(timeoutError);
                                else if (!response?.success) reject(new Error("Cancellation was rejected."));
                                else resolve(response);
                            });
                        });
                        if (result?.battleId) cancelledBattleIdsRef.current.add(result.battleId);
                        if (["cancelled", "idle", "stale", "matched"].includes(result?.status)) return;
                    } catch { /* Cancellation falls back to HTTP. */ }
                }
                try {
                    const response = await api("/battle/cancel-search", {
                        method: "POST",
                        body: JSON.stringify({ request_id: requestId })
                    });
                    const result = response.data;
                    if (result?.battleId) cancelledBattleIdsRef.current.add(result.battleId);
                    if (["cancelled", "idle", "stale", "matched"].includes(result?.status)) return;
                } catch { /* Retry after a short delay. */ }
                await wait(250 * (2 ** attempt));
            }
        };
        void cancelInBackground();
    };

    return { findOpponent, cancelSearch };
}