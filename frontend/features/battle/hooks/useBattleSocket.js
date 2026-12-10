// features/battle/hooks/useBattleSocket.js
import { useEffect, useRef, useState } from "react";
import { authApi } from "@/lib/api";
import { connectSocket } from "@/lib/socket";
import { uniqueChatMessages } from "@/features/battle/utils/chatMessages";

const ANSWER_FEEDBACK_MS = 1400;
const MATCH_INTRO_DURATION_MS = 3000;

export default function useBattleSocket({ battleRequestId, battleId, state, refs }) {
    const { setDisconnected, setStatus, setError, setConfig, setQuestion, setQuestionIndex, setSelected, setAnswerState, setTimeLimit, setAnsweredUsers, setAnswerResults, setPhase, setBattle, setFinal, setMessages, setFriendInvite, setFriendChallengeState, setUnreadMessages } = state;
    const { phaseRef, meRef, configRef, answerPendingRef, selectedRef, answerStateRef, matchRequestIdRef, serverSearchStartedRef, cancelledRequestIdsRef, matchSearchIdRef, cancelRequestedRef, friendContextRef, cancelledBattleIdsRef, battleIdRef, matchAbortRef, chatOpenRef } = refs;

    const socketRef = useRef(null);
    const [socketReady, setSocketReady] = useState(false);
    const reconnectTimerRef = useRef(null);
    const reconnectAttemptRef = useRef(0);
    const authRefreshRef = useRef(null);
    const connectionFailureRef = useRef(null);
    const connectionWaitRejectRef = useRef(null);
    const nextQuestionTimerRef = useRef(null);
    const matchIntroTimerRef = useRef(null);
    const pendingNextQuestionRef = useRef(null);

    useEffect(() => {
        let disposed = false;
        const socket = connectSocket("/battle", {
            auth: { reconnect: true },
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 500,
            reconnectionDelayMax: 5000,
            timeout: 10000
        });
        socketRef.current = socket;

        const scheduleReconnect = () => {
            if (disposed || connectionFailureRef.current || socket.connected || socket.active || reconnectTimerRef.current) return;
            const attempt = Math.min(reconnectAttemptRef.current, 5);
            reconnectAttemptRef.current += 1;
            const delay = Math.min(1000 * (2 ** attempt), 15000) + Math.floor(Math.random() * 500);
            reconnectTimerRef.current = setTimeout(() => {
                reconnectTimerRef.current = null;
                if (!disposed && !connectionFailureRef.current && !socket.connected && !socket.active) {
                    socket.connect();
                }
            }, delay);
        };

        const onConnect = () => {
            clearTimeout(reconnectTimerRef.current);
            reconnectTimerRef.current = null;
            reconnectAttemptRef.current = 0;
            connectionFailureRef.current = null;
            setSocketReady(true);
            setDisconnected(false);
            setStatus(phaseRef.current === "searching" ? "অন্য খেলোয়াড়ের অপেক্ষায়…" : battleRequestId || battleId ? "ব্যাটল শুরু হচ্ছে…" : " ");
        };

        const onDisconnect = () => {
            setSocketReady(false);
            if (!disposed && !connectionFailureRef.current && !socket.active) scheduleReconnect();
        };

        const onConnectError = (event) => {
            setSocketReady(false);
            if (event.data?.code === "AUTHENTICATION_FAILED") {
                if (authRefreshRef.current) return;
                const refreshPromise = authApi.refresh();
                authRefreshRef.current = refreshPromise;
                refreshPromise
                    .then(() => {
                        if (disposed) return;
                        connectionFailureRef.current = null;
                        reconnectAttemptRef.current = 0;
                        if (!socket.connected) socket.connect();
                    })
                    .catch((refreshError) => {
                        if (disposed) return;
                        if (refreshError.status && refreshError.status < 500 && refreshError.status !== 429) {
                            const failure = new Error("সেশন শেষ হয়েছে। আবার লগইন করে ব্যাটলে ফিরুন।");
                            connectionFailureRef.current = failure;
                            setError(failure.message);
                            connectionWaitRejectRef.current?.(failure);
                            socket.disconnect();
                            return;
                        }
                        scheduleReconnect();
                    })
                    .finally(() => { authRefreshRef.current = null; });
                return;
            }
            if (event.data?.retryable || event.message?.includes("already connected") || !socket.active) {
                scheduleReconnect();
            }
        };

        const onOnline = () => {
            if (!socket.connected && !socket.active) scheduleReconnect();
        };

        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);
        socket.on("connect_error", onConnectError);
        window.addEventListener("online", onOnline);

        socket.on("CHAT_CONFIG", (data) => setConfig((old) => ({ ...old, ...data })));

        const showNextQuestion = (data) => {
            answerPendingRef.current = false;
            setQuestion(data.question);
            setQuestionIndex(data.index);
            setSelected(null);
            setAnswerState(null);
            matchRequestIdRef.current = null;
            serverSearchStartedRef.current = false;
            setTimeLimit(Number(data.timeout_seconds ?? configRef.current.timeout));
            setAnsweredUsers({});
            setAnswerResults({});
            phaseRef.current = "active";
            setPhase("active");
            setStatus(" ");
        };

        const receiveNextQuestion = (data) => {
            if (phaseRef.current === "intro") {
                const pending = pendingNextQuestionRef.current;
                if (!pending || Number(data.index) >= Number(pending.index)) {
                    pendingNextQuestionRef.current = data;
                }
                return;
            }
            clearTimeout(nextQuestionTimerRef.current);
            if (selectedRef.current && (answerStateRef.current?.resolved || answerStateRef.current?.pending)) {
                nextQuestionTimerRef.current = setTimeout(() => showNextQuestion(data), ANSWER_FEEDBACK_MS);
                return;
            }
            showNextQuestion(data);
        };

        const beginMatchIntro = () => {
            clearTimeout(matchIntroTimerRef.current);
            phaseRef.current = "intro";
            setPhase("intro");
            setStatus(" ");
            matchIntroTimerRef.current = setTimeout(() => {
                matchIntroTimerRef.current = null;
                if (phaseRef.current !== "intro") return;

                // ✅ FIX: Check if we already have a pending question
                const pendingQuestion = pendingNextQuestionRef.current;
                pendingNextQuestionRef.current = null;

                if (pendingQuestion) {
                    // Skip "starting" phase - go directly to active to avoid loading flash
                    showNextQuestion(pendingQuestion);
                } else {
                    // No question yet, show preparing screen
                    phaseRef.current = "starting";
                    setPhase("starting");
                }
            }, MATCH_INTRO_DURATION_MS);
        };

        socket.on("NO_OPPONENT_FOUND", (data) => {
            if (cancelledRequestIdsRef.current.has(data?.searchId) || (data?.searchId && data.searchId !== matchSearchIdRef.current)) return;
            matchRequestIdRef.current = null;
            matchSearchIdRef.current = null;
            serverSearchStartedRef.current = false;
            cancelRequestedRef.current = false;
            phaseRef.current = "idle";
            setPhase("idle");
            setStatus("কোনো প্রতিপক্ষ পাওয়া যায়নি। প্রস্তুত হলে আবার চেষ্টা করুন।");
            setError(" ");
        });

        socket.on("STARTING_BATTLE", (data) => {
            if (cancelledBattleIdsRef.current.has(data?.battleId) || cancelledRequestIdsRef.current.has(data?.requestId)) return;
            const isFriendContext = friendContextRef.current;
            if (!isFriendContext) {
                if (data?.requestId && data.requestId !== matchRequestIdRef.current) return;
                if (data?.requestId && !matchRequestIdRef.current) return;
            }
            setBattle(data);
            setFinal(null);
            setMessages([]);
            pendingNextQuestionRef.current = null;
            beginMatchIntro();
            setError(" ");
            if (isFriendContext) {
                setFriendInvite(null);
                setFriendChallengeState("idle");
            }
        });

        socket.on("BATTLE_STATE_SNAPSHOT", (data) => {
            if (cancelledBattleIdsRef.current.has(data?.battleId)) return;
            clearTimeout(matchIntroTimerRef.current);
            matchIntroTimerRef.current = null;
            pendingNextQuestionRef.current = null;
            setBattle(data);
            setQuestion(data.question);
            setQuestionIndex(data.current_index ?? 0);
            setTimeLimit(Number(data.timeout_seconds ?? configRef.current.timeout));
            setSelected(data.hasAnswered ? "submitted" : null);
            setAnsweredUsers(data.hasAnswered ? { [data.yourUserId]: true } : {});
            setAnswerResults({});
            setMessages(uniqueChatMessages(data.chat));
            if (data.phase === "starting" && Number(data.current_index) < 0) {
                setQuestion(null);
                pendingNextQuestionRef.current = null;
                beginMatchIntro();
            } else {
                const snapshotPhase = data.phase === "finalizing" ? "starting" : "active";
                phaseRef.current = snapshotPhase;
                setPhase(snapshotPhase);
            }
            setDisconnected(false);
        });

        socket.on("NEXT_QUESTION", (data) => {
            if (cancelledBattleIdsRef.current.has(data?.battleId)) return;
            receiveNextQuestion(data);
        });

        socket.on("MATCHMAKING_CANCELLED", (data) => {
            if (data?.requestId && data.requestId !== matchRequestIdRef.current && data.battleId !== battleIdRef.current) return;
            if (data?.requestId) cancelledRequestIdsRef.current.add(data.requestId);
            if (data?.battleId) cancelledBattleIdsRef.current.add(data.battleId);
            matchAbortRef.current?.abort();
            matchRequestIdRef.current = null;
            serverSearchStartedRef.current = false;
            cancelRequestedRef.current = false;
            clearTimeout(matchIntroTimerRef.current);
            matchIntroTimerRef.current = null;
            pendingNextQuestionRef.current = null;
            setBattle(null);
            setQuestion(null);
            phaseRef.current = "idle";
            setPhase("idle");
            setStatus(" ");
            setError(" ");
        });

        socket.on("PLAYER_ANSWERED", (data) => {
            setAnsweredUsers((old) => ({ ...old, [data.userId]: true }));
            if (typeof data.correct === "boolean") setAnswerResults((old) => ({ ...old, [data.userId]: data.correct }));
            if (data.userId !== meRef.current && typeof data.correct === "boolean") {
                if (data.correct) {
                    setBattle((old) => {
                        if (!old) return old;
                        return { ...old, scores: { ...(old.scores || {}), [data.userId]: Number(old.scores?.[data.userId] || 0) + 1 } };
                    });
                }
                setStatus(data.correct ? "আপনার প্রতিপক্ষ সঠিক উত্তর দিয়েছেন।" : "আপনার প্রতিপক্ষের উত্তর ভুল হয়েছে।");
            }
        });

        socket.on("ROUND_TIMEOUT", () => {
            setStatus("সময় শেষ। পরের রাউন্ডে যাওয়া হচ্ছে…");
            setAnswerState((old) => old || { timeout: true });
        });

        socket.on("USER_DISCONNECTED", (data) => {
            setDisconnected(data.userId !== meRef.current);
            setStatus("প্রতিপক্ষের সংযোগ বিচ্ছিন্ন হয়েছে। কিছুক্ষণ অপেক্ষা করুন…");
        });

        socket.on("USER_RECONNECTED", (data) => {
            setDisconnected(false);
            setStatus(data.userId !== meRef.current ? "আপনার প্রতিপক্ষ ফিরে এসেছেন।" : "সংযোগ আবার চালু হয়েছে।");
        });

        socket.on("CHAT_MESSAGE", (message) => {
            setMessages((old) => uniqueChatMessages([...old, message]));
            if (!chatOpenRef.current) setUnreadMessages((old) => old + 1);
        });

        socket.on("display_typing", (data) => {
            if (data?.userId !== meRef.current) {
                setStatus(data?.isTyping ? "আপনার প্রতিপক্ষ লিখছেন…" : " ");
            }
        });

        socket.on("FINALIZE_BATTLE", (data) => {
            clearTimeout(matchIntroTimerRef.current);
            matchIntroTimerRef.current = null;
            setFinal(data);
            phaseRef.current = "finished";
            setPhase("finished");
            setQuestion(null);
            setSelected(null);
            setStatus(" ");
        });

        socket.on("BATTLE_ERROR", (data) => {
            clearTimeout(matchIntroTimerRef.current);
            matchIntroTimerRef.current = null;
            setError(data.message || "ব্যাটল চালিয়ে যাওয়া যায়নি।");
            setDisconnected(false);
            setStatus(" ");
            phaseRef.current = "idle";
            setPhase("idle");
            if (friendContextRef.current) {
                setFriendInvite(null);
                setFriendChallengeState("idle");
            }
        });

        socket.on("FRIEND_BATTLE_REJECTED", () => {
            if (!friendContextRef.current) return;
            setFriendInvite(null);
            setFriendChallengeState("idle");
            setPhase("idle");
            setStatus("বন্ধু ব্যাটল অনুরোধটি প্রত্যাখ্যান করেছেন।");
            setError(" ");
        });

        return () => {
            disposed = true;
            matchAbortRef.current?.abort();
            clearTimeout(reconnectTimerRef.current);
            clearTimeout(nextQuestionTimerRef.current);
            clearTimeout(matchIntroTimerRef.current);
            window.removeEventListener("online", onOnline);
            socket.disconnect();
            socket.removeAllListeners();
            if (socketRef.current === socket) socketRef.current = null;
        };
    }, []);

    return { socketRef, socketReady, connectionFailureRef, connectionWaitRejectRef };
}