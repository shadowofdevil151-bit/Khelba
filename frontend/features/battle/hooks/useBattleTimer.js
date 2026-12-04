import { useEffect, useRef, useState } from "react";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";

export default function useBattleTimer({
    phase,
    questionIndex,
    timeLimit,
    timerBarDesktopRef,
    timerBarMobileRef,
    timerTextDesktopRef,
    timerTextMobileRef
}) {
    const timerRafRef = useRef(null);
    const [isTimeUp, setIsTimeUp] = useState(false);

    useEffect(() => {
        if (phase !== "active" || !timeLimit) {
            cancelAnimationFrame(timerRafRef.current);
            setIsTimeUp(false);
            return undefined;
        }

        const startTime = performance.now();
        const totalMs = timeLimit * 1000;
        const initialTime = `${formatBanglaNumber(Math.ceil(timeLimit))} সে`;

        if (timerTextMobileRef.current) {
            timerTextMobileRef.current.textContent = initialTime;
            timerTextMobileRef.current.classList.remove("battle-timer-urgent-text");
        }
        [timerBarMobileRef.current, timerBarDesktopRef.current].forEach((bar) => {
            if (!bar) return;
            bar.style.width = "100%";
            bar.classList.remove("battle-timer-urgent-bar");
        });

        const tick = () => {
            const elapsed = performance.now() - startTime;
            const remainingMs = Math.max(0, totalMs - elapsed);
            const remainingSecs = Math.ceil(remainingMs / 1000);
            const percent = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
            const isUrgent = remainingSecs <= 10;

            if (timerTextMobileRef.current) {
                timerTextMobileRef.current.textContent = `${formatBanglaNumber(remainingSecs)} সে`;
                timerTextMobileRef.current.classList.toggle("battle-timer-urgent-text", isUrgent);
            }
            if (timerTextDesktopRef.current) {
                timerTextDesktopRef.current.textContent = `${formatBanglaNumber(remainingSecs)} সেকেন্ড`;
                timerTextDesktopRef.current.classList.toggle("battle-timer-urgent-text", isUrgent);
            }
            if (timerBarMobileRef.current) {
                timerBarMobileRef.current.style.width = `${percent}%`;
                timerBarMobileRef.current.classList.toggle("battle-timer-urgent-bar", isUrgent);
            }
            if (timerBarDesktopRef.current) {
                timerBarDesktopRef.current.style.width = `${percent}%`;
                timerBarDesktopRef.current.classList.toggle("battle-timer-urgent-bar", isUrgent);
            }

            if (remainingMs <= 0) setIsTimeUp(true);
            else timerRafRef.current = requestAnimationFrame(tick);
        };

        tick();
        return () => {
            cancelAnimationFrame(timerRafRef.current);
            setIsTimeUp(false);
        };
    }, [phase, questionIndex, timeLimit, timerBarDesktopRef, timerBarMobileRef, timerTextDesktopRef, timerTextMobileRef]);

    return isTimeUp;
}
