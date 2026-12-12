"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useRouter, useSearchParams } from "next/navigation";
import { academySubjectsForLevel } from "@/lib/mcqData";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import { useAuth } from "@/hooks/useAuth";
import LoadingState from "@/components/LoadingState";
import BattleActiveScreen from "@/features/battle/components/BattleActiveScreen";
import BattleIntroScreen from "@/features/battle/components/BattleIntroScreen";
import BattleLobbyScreen from "@/features/battle/components/BattleLobbyScreen";
import BattlePreparingScreen from "@/features/battle/components/BattlePreparingScreen";
import BattleResultScreen from "@/features/battle/components/BattleResultScreen";
import useBattleAnalytics from "@/features/battle/hooks/useBattleAnalytics";
import useBattleMatchmaking from "@/features/battle/hooks/useBattleMatchmaking";
import useBattleSocket from "@/features/battle/hooks/useBattleSocket";
import useBattleTimer from "@/features/battle/hooks/useBattleTimer";
import { useAnalytics } from "@/contexts/AnalyticsProvider";

const DEFAULT_CONFIG = { timeout: 45, maxMessageLength: 500, messagesPerMinute: 40 };
const LIVE_PHASES = ["intro", "starting", "active"];
const LAST_BATTLE_KEY = "khelba:last-battle";
const START_RESYNC_MS = 5000;
const QUIT_RESULT_WAIT_MS = 4000;

// Survives a page refresh in the middle of a battle.
function readLastBattle(id) {
    try {
        const saved = JSON.parse(window.sessionStorage.getItem(LAST_BATTLE_KEY));
        return saved && saved.battleId === id ? saved : null;
    } catch {
        return null;
    }
}

export default function BattlePage({ routeView = "hub", routeSubjectCode = null, routeBattleId = null }) {
    const { user } = useAuth();
    const { invalidateBattle, invalidateAcademic } = useAnalytics();
    const searchParams = useSearchParams();
    const router = useRouter();
    const friendId = searchParams.get("friendId");
    const battleRequestId = searchParams.get("battleRequestId");
    const battleId = routeBattleId || searchParams.get("battleId");
    const level = user?.profile?.education_level || "HSC";
    const profileStream = user?.profile?.education_stream || "SCIENCE";

    const [phase, setPhase] = useState(() => {
        if (battleRequestId || battleId) return "starting";
        if (routeView === "chapters" && routeSubjectCode) return "idle";
        return "idle";
    });
    const [status, setStatus] = useState("");
    const [error, setError] = useState("");
    const [showBattleHistory, setShowBattleHistory] = useState(false);

    const {
        battleAnalytics,
        battleAnalyticsError,
        battleAnalyticsLoading,
        setAnalyticsRefreshKey
    } = useBattleAnalytics(phase);

    const [selectedSubject, setSelectedSubject] = useState(() => {
        if (routeView !== "chapters" || !routeSubjectCode) return null;
        const subjects = academySubjectsForLevel(level, profileStream);
        return subjects.find((item) => item.papers.some((paper) => paper.code === routeSubjectCode)) || null;
    });
    const [subject, setSubject] = useState(() => {
        if (routeView === "chapters" && routeSubjectCode) return routeSubjectCode;
        return "";
    });
    const [chapter, setChapter] = useState(() => {
        if (routeView !== "chapters" || !routeSubjectCode) return "1";
        const subjects = academySubjectsForLevel(level, profileStream);
        const paper = subjects
            .find((item) => item.papers.some((p) => p.code === routeSubjectCode))
            ?.papers.find((p) => p.code === routeSubjectCode);
        if (!paper) return "1";
        const chapterIndex = paper.shortCode === "BNG" && paper.paper === 1
            ? paper.chapterSections?.findIndex((section) => section === "prose")
            : -1;
        return String(paper.chapterNumbers[chapterIndex >= 0 ? chapterIndex : 0] ?? 1);
    });
    const [selectedChapterSection, setSelectedChapterSection] = useState("prose");
    const streamSubjects = useMemo(() => academySubjectsForLevel(level, profileStream), [level, profileStream]);

    const [battle, setBattle] = useState(null);
    const [question, setQuestion] = useState(null);
    const [questionIndex, setQuestionIndex] = useState(0);
    const [selected, setSelected] = useState(null);
    const [answerState, setAnswerState] = useState(null);
    const [answeredUsers, setAnsweredUsers] = useState({});
    const [answerResults, setAnswerResults] = useState({});
    const [timeLimit, setTimeLimit] = useState(DEFAULT_CONFIG.timeout);

    const timerTextMobileRef = useRef(null);
    const timerTextDesktopRef = useRef(null);
    const timerBarMobileRef = useRef(null);
    const timerBarDesktopRef = useRef(null);

    const isTimeUp = useBattleTimer({
        phase,
        questionIndex,
        timeLimit,
        timerBarDesktopRef,
        timerBarMobileRef,
        timerTextDesktopRef,
        timerTextMobileRef
    });

    const [messages, setMessages] = useState([]);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [unreadMessages, setUnreadMessages] = useState(0);
    const [chatText, setChatText] = useState("");
    const [chatSending, setChatSending] = useState(false);
    const [final, setFinal] = useState(null);
    const [opponentFriendRelation, setOpponentFriendRelation] = useState(null);
    const [friendRequestState, setFriendRequestState] = useState("idle");
    const [isQuitConfirmOpen, setIsQuitConfirmOpen] = useState(false);
    const [hasQuit, setHasQuit] = useState(false);
    const [pendingSearch, setPendingSearch] = useState(null);
    const searchedChapterRef = useRef(null);
    const [disconnected, setDisconnected] = useState(false);
    const [config, setConfig] = useState(DEFAULT_CONFIG);
    const [friendChallengeState, setFriendChallengeState] = useState("idle");
    const friendAcceptAttemptRef = useRef(null);
    const [friendInvite, setFriendInvite] = useState(null);
    const [friendInviteRemaining, setFriendInviteRemaining] = useState(0);
    const friendContextRef = useRef(false);

    const me = battle?.yourUserId;
    const opponent = useMemo(() => battle?.players?.find((item) => item.userId !== me), [battle, me]);
    const ownPlayer = useMemo(() => battle?.players?.find((item) => item.userId === me), [battle, me]);
    const ownScore = final?.scores?.[me] ?? battle?.scores?.[me] ?? 0;
    const opponentScore = final?.scores?.[opponent?.userId] ?? battle?.scores?.[opponent?.userId] ?? 0;

    const routeSelection = useMemo(() => {
        if (routeView !== "chapters" || !routeSubjectCode) return null;
        const owner = streamSubjects.find((item) => item.papers.some((paper) => paper.code === routeSubjectCode));
        const paper = owner?.papers.find((item) => item.code === routeSubjectCode);
        return owner && paper ? { owner, paper } : null;
    }, [routeSubjectCode, routeView, streamSubjects]);

    useLayoutEffect(() => {
        if (routeView === "hub") {
            setSelectedSubject(null);
            setSubject("");
            return;
        }
        if (!routeSelection) return;
        if (
            selectedSubject?.code === routeSelection.owner.code &&
            subject === routeSelection.paper.code
        ) {
            return;
        }
        const chapterIndex = routeSelection.paper.shortCode === "BNG" && routeSelection.paper.paper === 1
            ? routeSelection.paper.chapterSections?.findIndex((section) => section === "prose")
            : -1;
        setSelectedSubject(routeSelection.owner);
        setSubject(routeSelection.paper.code);
        setChapter(String(routeSelection.paper.chapterNumbers[chapterIndex >= 0 ? chapterIndex : 0] ?? 1));
        setSelectedChapterSection("prose");
    }, [routeSelection, routeView]);

    const selectedPaper = selectedSubject?.papers.find((paper) => paper.code === subject) || selectedSubject?.papers[0] || null;
    const isBanglaFirstPaper = selectedPaper?.shortCode === "BNG" && selectedPaper.paper === 1;
    const visibleChapters = useMemo(() => {
        if (!selectedPaper) return [];
        if (!isBanglaFirstPaper) return selectedPaper.chapters.map((name, index) => ({
            name,
            chapterNumber: selectedPaper.chapterNumbers[index]
        }));
        return selectedPaper.chapters
            .map((name, index) => ({
                name,
                chapterNumber: selectedPaper.chapterNumbers[index],
                section: selectedPaper.chapterSections?.[index]
            }))
            .filter((item) => item.section === selectedChapterSection);
    }, [isBanglaFirstPaper, selectedChapterSection, selectedPaper]);

    const phaseRef = useRef(phase);
    const meRef = useRef(me);
    const configRef = useRef(config);
    const questionIndexRef = useRef(questionIndex);
    const battleIdRef = useRef(battle?.battleId);
    const answerPendingRef = useRef(false);
    const chatPendingRef = useRef(false);
    const chatOpenRef = useRef(false);
    const chatMessagesRef = useRef(null);
    const selectedRef = useRef(selected);
    const answerStateRef = useRef(answerState);
    const matchRequestRef = useRef(null);
    const matchAbortRef = useRef(null);
    const matchRequestIdRef = useRef(null);
    const matchSearchIdRef = useRef(null);
    const serverSearchStartedRef = useRef(false);
    const cancelRequestedRef = useRef(false);
    const cancelledRequestIdsRef = useRef(new Set());
    const cancelledBattleIdsRef = useRef(new Set());

    const {
        socketRef,
        socketReady,
        connectionFailureRef,
        connectionWaitRejectRef,
        clearBattleTimers
    } = useBattleSocket({
        battleRequestId,
        battleId,
        state: {
            setDisconnected,
            setStatus,
            setError,
            setConfig,
            setQuestion,
            setQuestionIndex,
            setSelected,
            setAnswerState,
            setTimeLimit,
            setAnsweredUsers,
            setAnswerResults,
            setPhase,
            setBattle,
            setFinal,
            setMessages,
            setFriendInvite,
            setFriendChallengeState,
            setUnreadMessages
        },
        refs: {
            phaseRef,
            meRef,
            configRef,
            answerPendingRef,
            selectedRef,
            answerStateRef,
            matchRequestIdRef,
            serverSearchStartedRef,
            cancelledRequestIdsRef,
            matchSearchIdRef,
            cancelRequestedRef,
            friendContextRef,
            cancelledBattleIdsRef,
            battleIdRef,
            matchAbortRef,
            chatOpenRef
        }
    });

    useEffect(() => { phaseRef.current = phase; }, [phase]);
    useEffect(() => { meRef.current = me; }, [me]);
    useEffect(() => { configRef.current = config; }, [config]);
    useEffect(() => {
        if (phase !== "finished" || !final) return;
        invalidateBattle();
        invalidateAcademic();
    }, [phase, final, invalidateBattle, invalidateAcademic]);

    const isBattleFocused = Boolean(
        (routeView === "match" && !["idle", "finished"].includes(phase)) ||
        (battle && ["intro", "starting", "active", "reconnecting"].includes(phase))
    );
    useEffect(() => {
        if (isBattleFocused) document.body.dataset.battleFocus = "true";
        else delete document.body.dataset.battleFocus;
        return () => { delete document.body.dataset.battleFocus; };
    }, [isBattleFocused]);

    useEffect(() => { questionIndexRef.current = questionIndex; }, [questionIndex]);
    useEffect(() => { battleIdRef.current = battle?.battleId; }, [battle?.battleId]);
    useEffect(() => { selectedRef.current = selected; }, [selected]);
    useEffect(() => { answerStateRef.current = answerState; }, [answerState]);
    useEffect(() => { chatOpenRef.current = isChatOpen; }, [isChatOpen]);
    useEffect(() => {
        friendContextRef.current = Boolean(friendId) || Boolean(battleRequestId) || Boolean(battleId) || friendChallengeState === "sent";
    }, [friendId, battleRequestId, battleId, friendChallengeState]);

    useEffect(() => {
        if (battleId && routeView !== "match") {
            const friendQuery = friendId ? `?friendId=${encodeURIComponent(friendId)}` : "";
            router.replace(`/battle/match/${encodeURIComponent(battleId)}${friendQuery}`);
        }
    }, [battleId, friendId, routeView, router]);

    useEffect(() => {
        if (!battle?.battleId || routeView === "match" || !LIVE_PHASES.includes(phase)) return;
        const friendQuery = friendId ? `?friendId=${encodeURIComponent(friendId)}` : "";
        router.replace(`/battle/match/${encodeURIComponent(battle.battleId)}${friendQuery}`);
    }, [battle?.battleId, friendId, phase, routeView, router]);

    useEffect(() => {
        if (routeView !== "chapters" || !streamSubjects.length || routeSelection) return;
        if (user) router.replace("/battle");
    }, [routeSelection, routeView, router, streamSubjects, user]);

    useEffect(() => {
        if (phase !== "finished" || !opponent?.userId || opponent.isBot) {
            setOpponentFriendRelation(null);
            return undefined;
        }
        let cancelled = false;
        api("/users/friends")
            .then((response) => {
                if (!cancelled) setOpponentFriendRelation((response.data || []).find((item) => String(item.user) === String(opponent.userId)) || null);
            })
            .catch((requestError) => {
                if (!cancelled) setError(requestError.message || "বন্ধুত্বের অবস্থা জানা যায়নি।");
            });
        return () => { cancelled = true; };
    }, [phase, opponent?.userId, opponent?.isBot]);

    useEffect(() => {
        if (isChatOpen && chatMessagesRef.current) {
            chatMessagesRef.current.scrollTo({ top: chatMessagesRef.current.scrollHeight, behavior: "smooth" });
        }
    }, [isChatOpen, messages]);

    useEffect(() => {
        if (!socketReady || !battleRequestId || friendAcceptAttemptRef.current === battleRequestId) return undefined;
        friendAcceptAttemptRef.current = battleRequestId;
        searchedChapterRef.current = null; // the friend chose the chapter
        setError("");
        setPhase("starting");
        setStatus("ব্যাটল অনুরোধ গ্রহণ করা হচ্ছে…");
        api(`/friend-battles/${encodeURIComponent(battleRequestId)}/accept`, { method: "POST" })
            .then((body) => {
                const acceptedBattleId = body.data?.battleId;
                if (!acceptedBattleId) throw new Error("Accept response missing battleId.");
                setStatus("ব্যাটল শুরু হচ্ছে…");
                router.replace(`/battle/match/${encodeURIComponent(acceptedBattleId)}`);
            })
            .catch((requestError) => {
                friendAcceptAttemptRef.current = null;
                setPhase("idle");
                setStatus("");
                setError(requestError.message || "ব্যাটল অনুরোধ গ্রহণ করা যায়নি।");
                router.replace("/battle");
            });
        return undefined;
    }, [battleRequestId, router, socketReady]);

    const { findOpponent, cancelSearch } = useBattleMatchmaking({
        socketRef,
        selectedSubject,
        subject,
        chapter,
        setError,
        setStatus,
        setPhase,
        setBattle,
        setQuestion,
        refs: {
            phaseRef,
            matchRequestRef,
            matchAbortRef,
            matchRequestIdRef,
            matchSearchIdRef,
            serverSearchStartedRef,
            cancelRequestedRef,
            cancelledRequestIdsRef,
            cancelledBattleIdsRef
        },
        connectionFailureRef,
        connectionWaitRejectRef
    });

    // Remember the searched chapter so the result screen can search it again.
    const startSearch = (targetChapter = chapter) => {
        searchedChapterRef.current = String(targetChapter);
        return findOpponent(targetChapter);
    };

    const chapterRoute = (paperCode) => {
        const path = `/battle/chapters/${encodeURIComponent(paperCode)}`;
        return friendId ? `${path}?friendId=${encodeURIComponent(friendId)}` : path;
    };

    const selectSubject = (nextSubject) => {
        const firstPaper = nextSubject.papers[0];
        setStatus("");
        setError("");
        router.push(chapterRoute(firstPaper.code));
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const selectPaper = (paper) => {
        setStatus("");
        setError("");
        router.replace(chapterRoute(paper.code));
    };

    const backToSubjects = () => {
        const path = friendId ? `/battle?friendId=${encodeURIComponent(friendId)}` : "/battle";
        router.push(path);
    };

    const startRandomChapter = () => {
        if (!selectedPaper?.chapterNumbers?.length) return;
        const randomIndex = Math.floor(Math.random() * selectedPaper.chapterNumbers.length);
        const randomChapter = String(selectedPaper.chapterNumbers[randomIndex]);
        setChapter(randomChapter);
        void startSearch(randomChapter);
    };

    const challengeFriend = async (targetChapter = chapter) => {
        if (!friendId || !selectedSubject || !subject || friendChallengeState === "sending") return;
        setFriendChallengeState("sending");
        searchedChapterRef.current = String(targetChapter);
        setError("");
        try {
            const response = await api("/friend-battles", {
                method: "POST",
                body: JSON.stringify({ user_id: friendId, subject_code: subject, chapter: Number(targetChapter) })
            });
            setFriendChallengeState("sent");
            setFriendInvite({ requestId: response.data.requestId, expiresAt: new Date(response.data.expiresAt).getTime() });
            setStatus("ব্যাটল অনুরোধ পাঠানো হয়েছে। বন্ধু গ্রহণ করলে ব্যাটল শুরু হবে।");
        } catch (requestError) {
            setFriendChallengeState("idle");
            setError(requestError.message || "বন্ধুকে ব্যাটল অনুরোধ পাঠানো যায়নি।");
        }
    };

    useEffect(() => {
        if (!friendInvite) {
            setFriendInviteRemaining(0);
            return undefined;
        }
        const tick = () => {
            const secs = Math.max(0, Math.ceil((friendInvite.expiresAt - Date.now()) / 1000));
            setFriendInviteRemaining(secs);
            if (secs <= 0) {
                setFriendInvite(null);
                setFriendChallengeState("idle");
                setStatus("ব্যাটল অনুরোধের সময় শেষ হয়েছে।");
            }
        };
        tick();
        const id = setInterval(tick, 500);
        return () => clearInterval(id);
    }, [friendInvite]);

    const cancelFriendChallenge = async () => {
        if (!friendInvite) return;
        const requestId = friendInvite.requestId;
        setFriendInvite(null);
        setFriendChallengeState("idle");
        setStatus("");
        try { await api(`/friend-battles/${requestId}/cancel`, { method: "POST" }); } catch { /* best-effort */ }
    };

    const submitAnswer = (answer) => {
        const socket = socketRef.current;
        if (!socket || !socket.connected || selected || answerPendingRef.current || phase !== "active") {
            if (phase === "active" && (!socket || !socket.connected)) setError("সংযোগ প্রস্তুত নয়। একটু পরে আবার উত্তর দিন।");
            return;
        }
        const submittedIndex = questionIndex;
        const submittedBattleId = battle?.battleId;
        answerPendingRef.current = true;
        setSelected(answer);
        setAnswerState({ pending: true });
        socket.timeout(10000).emit("SUBMIT_ANSWER", { question_index: submittedIndex, answer }, (timeoutError, response) => {
            if (battleIdRef.current !== submittedBattleId || questionIndexRef.current !== submittedIndex) {
                answerPendingRef.current = false;
                return;
            }
            if (timeoutError) {
                answerPendingRef.current = false;
                setSelected(null);
                setAnswerState({ error: "সার্ভার উত্তরটি নিশ্চিত করেনি। আবার চেষ্টা করুন।" });
                return;
            }
            if (!response?.success) {
                answerPendingRef.current = false;
                if (response?.message?.toLowerCase().includes("already answered")) {
                    setAnswerState({ pending: false, resolved: true, message: "উত্তর আগেই জমা হয়েছে। পরের রাউন্ডের অপেক্ষা করুন।" });
                } else {
                    setSelected(null);
                    setAnswerState({ error: response?.message || "উত্তরটি গ্রহণ করা হয়নি।" });
                }
                return;
            }
            setAnswerState({ correct: response.correct === true, correctAnswer: response.correct_answer, resolved: true });
            setAnsweredUsers((old) => ({ ...old, [me]: true }));
            setAnswerResults((old) => ({ ...old, [me]: response.correct === true }));
            if (response.correct === true) {
                setBattle((old) => {
                    if (!old) return old;
                    return { ...old, scores: { ...(old.scores || {}), [me]: Number(old.scores?.[me] || 0) + 1 } };
                });
            }
        });
    };

    const sendChat = (overrideText) => {
        const usingOverride = typeof overrideText === "string";
        const message = (usingOverride ? overrideText : chatText).trim();
        if (!message || !socketRef.current || chatSending || chatPendingRef.current) return;
        chatPendingRef.current = true;
        setChatSending(true);
        const clientMessageId = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        socketRef.current.timeout(10000).emit("SEND_CHAT_MESSAGE", { message, client_message_id: clientMessageId }, (timeoutError, response) => {
            if (timeoutError) {
                setError("চ্যাট সার্ভার বার্তাটি নিশ্চিত করেনি।");
                chatPendingRef.current = false;
                setChatSending(false);
                return;
            }
            if (!response?.success) {
                setError(response?.message || "বার্তা পাঠানো যায়নি।");
                chatPendingRef.current = false;
                setChatSending(false);
                return;
            }
            if (!usingOverride) setChatText("");
            chatPendingRef.current = false;
            setChatSending(false);
        });
    };

    const requestOpponentFriend = async () => {
        if (!opponent?.userId || opponent.isBot || friendRequestState === "sending") return;
        setFriendRequestState("sending");
        setError("");
        try {
            await api(`/users/${opponent.userId}/friend-request`, { method: "POST", body: JSON.stringify({}) });
            setOpponentFriendRelation({ status: "requested", requestedBy: me });
            setFriendRequestState("sent");
        } catch (requestError) {
            setFriendRequestState("idle");
            setError(requestError.message || "বন্ধুত্বের অনুরোধ পাঠানো যায়নি।");
        }
    };

    // The server payload wins; local state and the saved copy are fallbacks.
    const currentBattleId = battle?.battleId || battleId;
    const lastBattle = readLastBattle(currentBattleId);
    const findSubject = (code) => streamSubjects.find((item) => item.papers.some((paper) => paper.code === code));
    const returnSubjectCode = [
        battle?.subjectCode, battle?.subject_code, final?.subjectCode, final?.subject_code, subject, lastBattle?.subjectCode
    ].find((code) => code && findSubject(code));
    const knownChapter = battle?.chapter ?? lastBattle?.chapter ?? searchedChapterRef.current;
    const battleChapter = knownChapter ?? chapter;

    useEffect(() => {
        if (!battle?.battleId || !returnSubjectCode) return;
        try {
            window.sessionStorage.setItem(LAST_BATTLE_KEY, JSON.stringify({
                battleId: battle.battleId, subjectCode: returnSubjectCode, chapter: knownChapter
            }));
        } catch { /* storage may be blocked */ }
    }, [battle?.battleId, returnSubjectCode, knownChapter]);

    const resetBattle = () => {
        if (battle?.battleId) cancelledBattleIdsRef.current.add(battle.battleId);
        clearBattleTimers();
        setBattle(null);
        setFinal(null);
        setQuestion(null);
        setQuestionIndex(0);
        setSelected(null);
        setAnswerState(null);
        setAnsweredUsers({});
        setAnswerResults({});
        setMessages([]);
        setUnreadMessages(0);
        setChatText("");
        setChatSending(false);
        setIsChatOpen(false);
        setIsQuitConfirmOpen(false);
        setHasQuit(false);
        setDisconnected(false);
        setFriendRequestState("idle");
        setError("");
        setStatus("");
        setPhase("idle");
        phaseRef.current = "idle";
        matchRequestRef.current = null;
        matchAbortRef.current = null;
        matchRequestIdRef.current = null;
        matchSearchIdRef.current = null;
        serverSearchStartedRef.current = false;
        cancelRequestedRef.current = false;
        answerPendingRef.current = false;
        chatPendingRef.current = false;
    };

    // Leaving a finished/dead match by browser Back or the nav bar.
    const previousRouteViewRef = useRef(routeView);
    useLayoutEffect(() => {
        const leftMatch = previousRouteViewRef.current === "match" && routeView !== "match";
        previousRouteViewRef.current = routeView;
        if (leftMatch && ["idle", "finished"].includes(phaseRef.current)) resetBattle();
    }, [routeView]);

    // Stuck in "starting": reconnect once so the server sends a fresh snapshot.
    const resyncedRef = useRef(null);
    useEffect(() => {
        if (phase !== "starting") return undefined;
        const key = battle?.battleId || battleId || battleRequestId;
        if (resyncedRef.current === key) return undefined;
        const timer = setTimeout(() => {
            resyncedRef.current = key;
            socketRef.current?.disconnect().connect();
        }, START_RESYNC_MS);
        return () => clearTimeout(timer);
    }, [phase, battle?.battleId, battleId, battleRequestId, socketRef]);

    // Quit: stay on this page until the result arrives (FINALIZE_BATTLE).
    const quit = () => {
        setIsQuitConfirmOpen(false);
        setHasQuit(true);
        socketRef.current?.emit("QUIT_BATTLE", {});
    };

    // Stuck before the first question: there is no result to show, so just leave.
    const leaveBattle = () => {
        socketRef.current?.emit("QUIT_BATTLE", {});
        handleBackToChapters();
    };

    // If the server sends no result, show the score we already have.
    useEffect(() => {
        if (!hasQuit || phase === "finished") return undefined;
        const timer = setTimeout(() => {
            clearBattleTimers();
            setFinal({ scores: battle?.scores || {} });
            phaseRef.current = "finished";
            setPhase("finished");
        }, QUIT_RESULT_WAIT_MS);
        return () => clearTimeout(timer);
    }, [hasQuit, phase]);

    // A very late result must not reopen the screen after the user has left.
    useLayoutEffect(() => {
        if (phase === "finished" && !battle && routeView !== "match") resetBattle();
    }, [phase, battle, routeView]);

    // "New opponent": start searching once the chapter route is ready.
    // Must stay below the effects that reset the old battle.
    useEffect(() => {
        if (!pendingSearch) return;
        if (routeView === "hub") {
            setPendingSearch(null);
            return;
        }
        const { subjectCode, chapter: target } = pendingSearch;
        if (routeView !== "chapters" || routeSubjectCode !== subjectCode || subject !== subjectCode || !selectedSubject || friendId) return;
        const paper = selectedSubject.papers.find((item) => item.code === subjectCode);
        const section = paper?.chapterSections?.[paper.chapterNumbers.findIndex((n) => String(n) === target)];
        if (section) setSelectedChapterSection(section);
        setChapter(target);
        setPendingSearch(null);
        void startSearch(target);
    }, [pendingSearch, routeView, routeSubjectCode, subject, selectedSubject, friendId]);

    const ownAvatar = ownPlayer?.avatar_url || ownPlayer?.avatar?.url || ownPlayer?.avatar || ownPlayer?.avatarUrl || ownPlayer?.profileImage || ownPlayer?.image?.url || "/avatar-placeholder.png";
    const opponentAvatar = opponent?.avatar_url || opponent?.avatar?.url || opponent?.avatar || opponent?.avatarUrl || opponent?.profileImage || opponent?.image?.url || "/avatar-placeholder.png";

    const playerAnswerTone = (userId) => {
        if (answerResults[userId] === true) return "border-emerald-400/50 bg-emerald-500/[.14] shadow-[0_0_22px_rgba(16,185,129,.12)]";
        if (answerResults[userId] === false) return "border-rose-400/50 bg-rose-500/[.14] shadow-[0_0_22px_rgba(244,63,94,.12)]";
        return "border-white/10 bg-[#171923]";
    };
    const playerAnswerLabel = (userId) => (
        answerResults[userId] === true ? "সঠিক" : answerResults[userId] === false ? "ভুল" : null
    );

    const handleBackToChapters = () => {
        resetBattle();
        // replace: browser Back must not reopen a finished match
        router.replace(returnSubjectCode ? `/battle/chapters/${encodeURIComponent(returnSubjectCode)}` : "/battle");
    };

    const handleNewOpponent = () => {
        const target = { subjectCode: returnSubjectCode, chapter: String(knownChapter) };
        resetBattle();
        setPendingSearch(target);
        router.replace(`/battle/chapters/${encodeURIComponent(target.subjectCode)}`);
    };

    if (pendingSearch) {
        return <LoadingState title="প্রতিপক্ষ খোঁজা হচ্ছে" detail="একটু অপেক্ষা করুন…" className="grid min-h-[100dvh] content-center" />;
    }
    if (hasQuit && phase !== "finished") {
        return <LoadingState title="ফলাফল আসছে" detail="একটু অপেক্ষা করুন…" className="grid min-h-[100dvh] content-center" />;
    }
    if (phase === "starting" && !battle && (battleId || battleRequestId)) {
        return <BattlePreparingScreen onExit={handleBackToChapters} />;
    }
    // A match URL with no live battle must never show the subject lobby.
    if (routeView === "match" && phase === "idle") {
        return <BattlePreparingScreen notice={error || status} onExit={handleBackToChapters} />;
    }
    if (routeView === "chapters" && phase === "idle" && (!user || !routeSelection)) {
        return <LoadingState title="অধ্যায় লোড হচ্ছে" />;
    }
    if (phase === "intro" && battle) {
        return <BattleIntroScreen ownPlayer={ownPlayer} ownAvatar={ownAvatar} opponent={opponent} opponentAvatar={opponentAvatar} selectedSubject={findSubject(returnSubjectCode) || selectedSubject} chapter={battleChapter} />;
    }
    if (phase === "starting" && battle) return <BattlePreparingScreen onExit={leaveBattle} />;
    if (phase === "idle" || phase === "searching" || phase === "starting") {
        return (
            <BattleLobbyScreen
                phase={phase}
                socketReady={socketReady}
                matchmakingWaitSeconds={config.matchmakingWaitSeconds}
                battleAnalytics={battleAnalytics}
                battleAnalyticsError={battleAnalyticsError}
                battleAnalyticsLoading={battleAnalyticsLoading}
                setAnalyticsRefreshKey={setAnalyticsRefreshKey}
                showBattleHistory={showBattleHistory}
                setShowBattleHistory={setShowBattleHistory}
                streamSubjects={streamSubjects}
                error={error}
                status={status}
                selectedSubject={selectedSubject}
                subject={subject}
                chapter={chapter}
                selectSubject={selectSubject}
                onBackToSubjects={backToSubjects}
                selectPaper={selectPaper}
                selectedChapterSection={selectedChapterSection}
                setSelectedChapterSection={setSelectedChapterSection}
                setChapter={setChapter}
                setStatus={setStatus}
                setError={setError}
                selectedPaper={selectedPaper}
                isBanglaFirstPaper={isBanglaFirstPaper}
                visibleChapters={visibleChapters}
                startRandomChapter={startRandomChapter}
                friendId={friendId}
                friendChallengeState={friendChallengeState}
                challengeFriend={challengeFriend}
                friendInvite={friendInvite}
                friendInviteRemaining={friendInviteRemaining}
                cancelFriendChallenge={cancelFriendChallenge}
                findOpponent={startSearch}
                cancelSearch={cancelSearch}
                ownPlayer={ownPlayer}
                opponent={opponent}
            />
        );
    }
    if (phase === "finished" && final) {
        return (
            <BattleResultScreen
                error={error}
                final={final}
                friendRequestState={friendRequestState}
                me={me}
                onBackToChapters={handleBackToChapters}
                onNewOpponent={returnSubjectCode && knownChapter != null ? handleNewOpponent : null}
                chapter={knownChapter}
                onRequestFriend={requestOpponentFriend}
                opponent={opponent}
                opponentFriendRelation={opponentFriendRelation}
                ownPlayer={ownPlayer}
                quitByMe={hasQuit}
                totalBattlePoints={final.totalBattlePoints}
            />
        );
    }
    return (
        <BattleActiveScreen
            answerState={answerState}
            chatMessageRef={chatMessagesRef}
            chatSending={chatSending}
            chatText={chatText}
            config={config}
            disconnected={disconnected}
            error={error}
            isChatOpen={isChatOpen}
            isQuitConfirmOpen={isQuitConfirmOpen}
            isTimeUp={isTimeUp}
            me={me}
            messages={messages}
            opponent={opponent}
            ownPlayer={ownPlayer}
            opponentAnswerTone={playerAnswerTone(opponent?.userId)}
            opponentAnswerLabel={playerAnswerLabel(opponent?.userId)}
            opponentAvatar={opponentAvatar}
            opponentScore={opponentScore}
            ownAnswerTone={playerAnswerTone(me)}
            ownAnswerLabel={playerAnswerLabel(me)}
            ownAvatar={ownAvatar}
            ownScore={ownScore}
            phaseStatus={status}
            question={question}
            questionIndex={questionIndex}
            selected={selected}
            setChatText={setChatText}
            setIsChatOpen={setIsChatOpen}
            setIsQuitConfirmOpen={setIsQuitConfirmOpen}
            setUnreadMessages={setUnreadMessages}
            sendChat={sendChat}
            submitAnswer={submitAnswer}
            timeLimit={timeLimit}
            timerBarDesktopRef={timerBarDesktopRef}
            timerBarMobileRef={timerBarMobileRef}
            timerTextDesktopRef={timerTextDesktopRef}
            timerTextMobileRef={timerTextMobileRef}
            unreadMessages={unreadMessages}
            quit={quit}
        />
    );
}