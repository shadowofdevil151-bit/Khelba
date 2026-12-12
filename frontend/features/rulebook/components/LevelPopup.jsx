"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

export default function LevelPopup({ level, onClose }) {
    const [isClosing, setIsClosing] = useState(false);

    const handleClose = () => {
        if (isClosing) return;
        setIsClosing(true);
        setTimeout(() => {
            onClose();
            setIsClosing(false);
        }, 250);
    };

    useEffect(() => {
        if (!level) return;
        const handleEscape = (e) => {
            if (e.key === "Escape") {
                setIsClosing(true);
                setTimeout(() => {
                    onClose();
                    setIsClosing(false);
                }, 250);
            }
        };
        document.addEventListener("keydown", handleEscape);
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", handleEscape);
            document.body.style.overflow = "";
        };
    }, [level, onClose]);

    if (!level) return null;

    // ✅ MYTHICAL STYLING: Dark rich text + bright multi-layered glow + serif font
    const renderStory = (story) => {
        const parts = story.split(/(<level>.*?<\/level>)/g);
        return parts.map((part, i) => {
            const match = part.match(/<level>(.*?)<\/level>/);
            if (match) {
                return (
                    <span
                        key={i}
                        className="font-serif font-black tracking-wide mx-0.5"
                        style={{
                            color: level.theme.highlight.color,
                            textShadow: `0 0 6px ${level.theme.highlight.glow}, 0 0 12px ${level.theme.highlight.glow}, 0 0 20px ${level.theme.highlight.glow}`,
                        }}
                    >
                        {match[1]}
                    </span>
                );
            }
            return <span key={i}>{part}</span>;
        });
    };

    return (
        <div
            className={`fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm sm:items-center sm:p-4 popup-backdrop ${isClosing ? "popup-backdrop-exit" : ""}`}
            onClick={handleClose}
        >
            <div
                className={`relative w-full max-w-md overflow-hidden rounded-t-3xl border-t sm:rounded-2xl sm:border ${level.theme.border} bg-gradient-to-br ${level.theme.gradient} shadow-2xl ${level.theme.glow} max-h-[85dvh] overflow-y-auto popup-panel-mobile sm:popup-panel-desktop ${isClosing ? "popup-panel-mobile-exit sm:popup-panel-desktop-exit" : ""}`}
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    onClick={handleClose}
                    className="sticky top-0 z-10 flex w-full justify-center bg-gradient-to-b from-black/40 to-transparent py-3 sm:hidden active:scale-95 transition-transform"
                    aria-label="বন্ধ করুন"
                >
                    <div className="h-1.5 w-16 rounded-full bg-white/30" />
                </button>

                <div className="p-6 pt-2 sm:pt-6">
                    <button
                        onClick={handleClose}
                        className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/10 text-white/80 backdrop-blur-sm transition active:scale-90 hover:bg-white/20 hover:text-white sm:right-4 sm:top-4 sm:h-10 sm:w-10"
                        aria-label="বন্ধ করুন"
                    >
                        <X size={20} strokeWidth={2.5} />
                    </button>

                    <div className="flex justify-center py-4 sm:py-6">
                        <div
                            className={`relative grid place-items-center rounded-full border-2 bg-black/80`}
                            style={{
                                width: "140px",
                                height: "140px",
                                borderColor: `rgba(${level.theme.glowColor}, 0.8)`,
                                boxShadow: `0 0 20px rgba(${level.theme.glowColor}, 0.7), 0 0 40px rgba(${level.theme.glowColor}, 0.5), inset 0 0 20px rgba(${level.theme.glowColor}, 0.4)`,
                                animation: `lightning-pulse-${level.id} 2.5s ease-in-out infinite`,
                            }}
                        >
                            <img
                                src={`/academic-level-acatars/${level.id}.webp`}
                                alt={level.name}
                                className="h-full w-full rounded-full object-cover drop-shadow-2xl"
                            />
                        </div>
                    </div>

                    <div className="mb-4 text-center">
                        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/40 sm:text-xs">
                            Academic Level · Tier {level.tier}
                        </p>
                        <h2 className={`mt-2 text-3xl font-black sm:text-4xl ${level.theme.text}`}>
                            {level.name}
                        </h2>
                    </div>

                    <div className="mb-5 rounded-xl border border-white/10 bg-black/30 p-4 backdrop-blur-sm sm:p-5">
                        <p className="text-sm leading-7 text-white/90 sm:text-base sm:leading-8">
                            {renderStory(level.story)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-black/50 p-4 backdrop-blur-md sm:p-5">
                        <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60">
                            <span className={`h-1.5 w-1.5 rounded-full ${level.theme.accent}`} />
                            নিয়মাবলী (Rules)
                        </h3>
                        <ul className="space-y-2.5">
                            {level.rules.map((rule, i) => (
                                <li key={i} className="flex gap-3 text-sm text-white/80">
                                    <span
                                        className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${level.theme.accent} shadow-[0_0_6px_currentColor]`}
                                    />
                                    <span className="leading-6">{rule}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>

            <style>{`
        @keyframes lightning-pulse-${level.id} {
          0%, 100% {
            box-shadow: 0 0 10px rgba(${level.theme.glowColor}, 0.5), 
                        0 0 20px rgba(${level.theme.glowColor}, 0.3), 
                        inset 0 0 10px rgba(${level.theme.glowColor}, 0.2);
          }
          50% {
            box-shadow: 0 0 20px rgba(${level.theme.glowColor}, 0.8), 
                        0 0 40px rgba(${level.theme.glowColor}, 0.5), 
                        inset 0 0 20px rgba(${level.theme.glowColor}, 0.4);
          }
        }

        @keyframes popup-fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes popup-fade-out { from { opacity: 1; } to { opacity: 0; } }
        @keyframes popup-slide-up { from { transform: translateY(100%); opacity: 0.5; } to { transform: translateY(0); opacity: 1; } }
        @keyframes popup-slide-down { from { transform: translateY(0); opacity: 1; } to { transform: translateY(100%); opacity: 0; } }
        @keyframes popup-scale-up { from { transform: scale(0.92); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes popup-scale-down { from { transform: scale(1); opacity: 1; } to { transform: scale(0.92); opacity: 0; } }
        
        .popup-backdrop { animation: popup-fade-in 250ms ease-out forwards; }
        .popup-backdrop-exit { animation: popup-fade-out 250ms ease-in forwards; }
        
        .popup-panel-mobile { animation: popup-slide-up 300ms cubic-bezier(0.32, 0.72, 0, 1) forwards; }
        .popup-panel-mobile-exit { animation: popup-slide-down 250ms cubic-bezier(0.32, 0.72, 0, 1) forwards; }
        
        @media (min-width: 640px) {
          .popup-panel-desktop { animation: popup-scale-up 300ms cubic-bezier(0.32, 0.72, 0, 1) forwards; }
          .popup-panel-desktop-exit { animation: popup-scale-down 250ms cubic-bezier(0.32, 0.72, 0, 1) forwards; }
        }
      `}</style>
        </div>
    );
}