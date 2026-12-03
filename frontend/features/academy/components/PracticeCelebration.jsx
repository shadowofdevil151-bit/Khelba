"use client";

import { useEffect, useMemo, useRef } from "react";
import { ArrowUpRight, Target, Trophy, X } from "lucide-react";
import celebrationInteractions from "@/data/academic-celebration-interaction.json";
import { formatBanglaNumber } from "@/lib/formatBanglaNumber";
import styles from "./PracticeCelebration.module.css";

const themes = {
    bad: {
        eyebrow: "RESET • REFLECT • RISE",
        title: "এবারটা কঠিন গেছে",
        message: "ভুলগুলো ধরতে পারলেই পরের ধাপটা সহজ হবে।",
        Icon: ArrowUpRight,
        fallbackDialogue: "একটু থামো, ভুলগুলো দেখে আবার চেষ্টা করি।",
        bursts: []
    },
    normal: {
        eyebrow: "KEEP BUILDING",
        title: "ভালো শুরু, এগিয়ে চলো",
        message: "আরেকটু অনুশীলনেই স্কোরটা আরও ভালো হবে।",
        Icon: Target,
        fallbackDialogue: "চেষ্টা ভালো হয়েছে—পরেরবার আরও কয়েকটা ঠিক করি!",
        bursts: []
    },
    good: {
        eyebrow: "EXCELLENT RUN",
        title: "দারুণ পারফরম্যান্স!",
        message: "এই ফোকাস আর ধারাবাহিকতা ধরে রাখো।",
        Icon: Trophy,
        fallbackDialogue: "অসাধারণ করেছ! এই ছন্দটা ধরে রাখো।",
        colors: ["#FBBF24", "#FDE68A", "#FB7185", "#FFFFFF"],
        bursts: [
            { x: 0.18, y: 0.42, count: 34, delay: 0 },
            { x: 0.82, y: 0.42, count: 34, delay: 180 },
            { x: 0.5, y: 0.3, count: 24, delay: 340 }
        ]
    }
};

function pickInteraction(tier) {
    const characters = (Array.isArray(celebrationInteractions?.[tier])
        ? celebrationInteractions[tier]
        : []
    ).filter((character) =>
        typeof character?.imageUrl === "string" &&
        character.imageUrl.trim() &&
        Array.isArray(character.dialogues) &&
        character.dialogues.some((dialogue) => typeof dialogue === "string" && dialogue.trim())
    );

    if (!characters.length) return null;

    const character = characters[Math.floor(Math.random() * characters.length)];
    const dialogues = character.dialogues.filter((dialogue) =>
        typeof dialogue === "string" && dialogue.trim()
    );

    return {
        imageUrl: character.imageUrl,
        dialogue: dialogues[Math.floor(Math.random() * dialogues.length)]
    };
}

export default function PracticeCelebration({
    accuracy = 0,
    correctCount = 0,
    total = 0,
    onClose
}) {
    const canvasRef = useRef(null);
    const score = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
    const tier = score < 30 ? "bad" : score <= 80 ? "normal" : "good";
    const theme = themes[tier];
    const Icon = theme.Icon;
    const interaction = useMemo(() => pickInteraction(tier), [tier]);

    useEffect(() => {
        if (tier !== "good") return undefined;

        let cancelled = false;
        let fire = null;
        const timers = [];

        const launch = async () => {
            try {
                const module = await import("canvas-confetti");
                if (cancelled || !canvasRef.current) return;

                const confetti = module.default || module;
                fire = confetti.create(canvasRef.current, {
                    resize: true,
                    useWorker: true,
                    disableForReducedMotion: true
                });

                theme.bursts.forEach((burst) => {
                    const timer = window.setTimeout(() => {
                        if (cancelled || !fire) return;
                        fire({
                            particleCount: burst.count,
                            spread: 360,
                            startVelocity: 28,
                            gravity: 0.95,
                            decay: 0.92,
                            ticks: 95,
                            scalar: 0.8,
                            shapes: ["circle", "square"],
                            colors: theme.colors,
                            origin: { x: burst.x, y: burst.y }
                        });
                    }, burst.delay);
                    timers.push(timer);
                });
            } catch (error) {
                console.error("Celebration animation failed:", error);
            }
        };

        launch();
        return () => {
            cancelled = true;
            timers.forEach(window.clearTimeout);
            fire?.reset();
        };
    }, [tier, theme]);

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, []);

    return (
        <div
            className={styles.backdrop}
            role="dialog"
            aria-modal="true"
            aria-labelledby="practice-celebration-title"
        >
            <canvas ref={canvasRef} className={styles.confettiCanvas} aria-hidden="true"/>

            <section className={`${styles.panel} ${styles[`${tier}Panel`]}`}>
                <div aria-hidden="true" className={styles.ambient}/>
                <div className={styles.content}>
                    <header className={styles.header}>
                        <div className={styles.eyebrow}>
                            <span className={styles.eyebrowDot}/>
                            {theme.eyebrow}
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className={styles.closeButton}
                            aria-label="ফলাফল বন্ধ করুন"
                            autoFocus
                        >
                            <X size={18}/>
                        </button>
                    </header>

                    <div className={styles.titleRow}>
                        <span className={styles.iconBox}><Icon size={21}/></span>
                        <div className="min-w-0">
                            <h2 id="practice-celebration-title" className={styles.title}>{theme.title}</h2>
                            <p className={styles.message}>{theme.message}</p>
                        </div>
                    </div>

                    <div className={styles.scoreRow}>
                        <div className={styles.score}>
                            {formatBanglaNumber(score)}<span>%</span>
                        </div>
                        <div className={styles.scoreCaption}>
                            <span>সঠিক উত্তরের হার</span>
                            <strong>{formatBanglaNumber(correctCount)} / {formatBanglaNumber(total)}টি</strong>
                        </div>
                    </div>

                    <div
                        className={styles.progressTrack}
                        role="progressbar"
                        aria-label="সঠিক উত্তরের হার"
                        aria-valuenow={score}
                        aria-valuemin={0}
                        aria-valuemax={100}
                    >
                        <div className={styles.progressFill} style={{ "--score": score / 100 }}/>
                    </div>

                    <div className={styles.reactionStage}>
                        <div className={`${styles.dialogueBox} ${interaction ? "" : styles.dialogueOnly}`}>
                            <p>{interaction?.dialogue || theme.fallbackDialogue}</p>
                        </div>
                        {interaction?.imageUrl && (
                            <div className={styles.characterFrame}>
                                <img src={interaction.imageUrl} alt="" draggable="false" className={styles.character}/>
                            </div>
                        )}
                        <span aria-hidden="true" className={styles.stageShine}/>
                    </div>

                    <div className={styles.resultNote}>
                        {tier === "bad"
                            ? "ভুলগুলো রিভিউ করে আবার চেষ্টা করো"
                            : tier === "normal"
                                ? "প্রতিটি চেষ্টায় আরও ভালো হচ্ছ"
                                : "এই ধারাবাহিকতাই তোমাকে এগিয়ে নেবে"}
                    </div>

                    <button type="button" onClick={onClose} className={styles.continueButton}>
                        ফলাফল দেখুন <span aria-hidden="true">→</span>
                    </button>
                </div>
            </section>
        </div>
    );
}
