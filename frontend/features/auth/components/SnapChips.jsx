"use client";

function Chip({ label, active, onClick, accent = "cyan" }) {
    const accents = {
        cyan: "border-cyan-400/40 bg-cyan-400/10 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.2)]",
        violet: "border-violet-400/40 bg-violet-400/10 text-violet-200 shadow-[0_0_12px_rgba(167,139,250,0.2)]",
        emerald: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200 shadow-[0_0_12px_rgba(52,211,153,0.2)]",
    };
    return (
        <button
            type="button"
            onClick={onClick}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all duration-200 active:scale-95 sm:text-sm ${active
                    ? accents[accent]
                    : "border-white/10 bg-white/[.02] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                }`}
        >
            {label}
        </button>
    );
}

export function LevelChips({ value, onChange }) {
    return (
        <div className="space-y-2">
            <label className="block text-xs font-medium text-zinc-400">শিক্ষার স্তর</label>
            <div className="grid grid-cols-2 gap-2">
                <Chip label="SSC" active={value === "SSC"} onClick={() => onChange("SSC")} accent="cyan" />
                <Chip label="HSC" active={value === "HSC"} onClick={() => onChange("HSC")} accent="violet" />
            </div>
        </div>
    );
}

export function ClassChips({ level, value, onChange }) {
    const options =
        level === "SSC"
            ? [
                { value: "9", label: "৯ম" },
                { value: "10", label: "১০ম" },
            ]
            : [
                { value: "11", label: "১১শ" },
                { value: "12", label: "১২শ" },
            ];

    return (
        <div className="space-y-2">
            <label className="block text-xs font-medium text-zinc-400">শ্রেণী</label>
            <div className="grid grid-cols-2 gap-2">
                {options.map((opt) => (
                    <Chip
                        key={opt.value}
                        label={opt.label}
                        active={value === opt.value}
                        onClick={() => onChange(opt.value)}
                        accent="emerald"
                    />
                ))}
            </div>
        </div>
    );
}

export function StreamChips({ value, onChange }) {
    const options = [
        { value: "SCIENCE", label: "বিজ্ঞান", accent: "cyan" },
        { value: "ARTS", label: "মানবিক", accent: "violet" },
        { value: "COMMERCE", label: "ব্যবসায়", accent: "emerald" },
    ];
    return (
        <div className="space-y-2">
            <label className="block text-xs font-medium text-zinc-400">বিভাগ</label>
            <div className="grid grid-cols-3 gap-2">
                {options.map((opt) => (
                    <Chip
                        key={opt.value}
                        label={opt.label}
                        active={value === opt.value}
                        onClick={() => onChange(opt.value)}
                        accent={opt.accent}
                    />
                ))}
            </div>
        </div>
    );
}