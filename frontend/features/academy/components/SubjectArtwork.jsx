import {
    Atom, BookOpen, BookText, Brain, BriefcaseBusiness, Calculator, 
    Cpu, Dna, FlaskConical, FlaskRound, Globe2, History, House, Landmark, 
    Leaf, Scale, Sprout, Baby, Palette, Clapperboard, TrendingUp, Banknote, 
    Apple, Music, ScrollText, Sigma, Factory, BarChart3, HeartHandshake, 
    Languages, Store, Map, Users, Lightbulb
} from "lucide-react";

const artworkBySubject = {
    // --- Science ---
    PHY: Atom, CHM: FlaskConical, BIO: Dna, HMT: Sigma, MAT: Calculator, 
    ICT: Cpu, SCI: FlaskRound, STA: BarChart3,
    // --- Commerce ---
    ACC: Calculator, BOM: BriefcaseBusiness, BUS: Store, FIN: Banknote, 
    FBI: Banknote, PMM: Factory,
    // --- Arts ---
    BNG: BookOpen, ENG: Languages, ECO: TrendingUp, GEO: Map, BGS: Globe2, 
    HIS: History, CIV: Scale, CCG: Landmark, PSY: Brain, SOC: Users, 
    LOG: Lightbulb, SWK: HeartHandshake, ISL: BookText, HIN: BookText, 
    IHC: ScrollText, ARB: Languages, SAN: ScrollText, PAL: ScrollText,
    // --- Vocational / Others ---
    AGR: Sprout, HMS: House, FNT: Apple, CHD: Baby, ARC: Palette, 
    DRA: Clapperboard, HCM: Music, LMS: Music, HMF: HeartHandshake,
    // --- Legacy / Numeric Codes ---
    "275": Cpu, "277": BriefcaseBusiness, "278": BarChart3
};

// ✅ UNIQUE COLORS: Every subject has a distinct, vibrant color tailored to its theme
const colorBySubject = {
    // Science
    PHY: "border-sky-500/30 text-sky-400",
    CHM: "border-emerald-500/30 text-emerald-400",
    BIO: "border-lime-500/30 text-lime-400",
    HMT: "border-violet-500/30 text-violet-400",
    MAT: "border-indigo-500/30 text-indigo-400",
    ICT: "border-fuchsia-500/30 text-fuchsia-400",
    SCI: "border-teal-500/30 text-teal-400",
    STA: "border-yellow-500/30 text-yellow-400",
    // Commerce
    ACC: "border-amber-500/30 text-amber-400",
    BOM: "border-orange-500/30 text-orange-400",
    BUS: "border-yellow-400/30 text-yellow-300",
    FIN: "border-green-500/30 text-green-400",
    FBI: "border-cyan-500/30 text-cyan-400",
    PMM: "border-rose-500/30 text-rose-400",
    // Arts
    BNG: "border-pink-500/30 text-pink-400",
    ENG: "border-blue-500/30 text-blue-400",
    ECO: "border-teal-400/30 text-teal-300",
    GEO: "border-green-600/30 text-green-500",
    BGS: "border-sky-600/30 text-sky-500",
    HIS: "border-amber-700/30 text-amber-500",
    CIV: "border-slate-500/30 text-slate-300",
    CCG: "border-indigo-600/30 text-indigo-500",
    PSY: "border-pink-400/30 text-pink-300",
    SOC: "border-sky-400/30 text-sky-300",
    LOG: "border-purple-500/30 text-purple-400",
    SWK: "border-violet-600/30 text-violet-500",
    ISL: "border-emerald-600/30 text-emerald-500",
    HIN: "border-orange-600/30 text-orange-500",
    IHC: "border-purple-400/30 text-purple-300",
    ARB: "border-lime-400/30 text-lime-300",
    SAN: "border-stone-500/30 text-stone-300",
    PAL: "border-zinc-500/30 text-zinc-300",
    // Vocational
    AGR: "border-green-400/30 text-green-300",
    HMS: "border-rose-400/30 text-rose-300",
    FNT: "border-orange-400/30 text-orange-300",
    CHD: "border-sky-300/30 text-sky-200",
    ARC: "border-fuchsia-400/30 text-fuchsia-300",
    DRA: "border-red-500/30 text-red-400",
    HCM: "border-violet-400/30 text-violet-300",
    LMS: "border-blue-400/30 text-blue-300",
    HMF: "border-pink-300/30 text-pink-200",
    // Legacy
    "275": "border-cyan-400/30 text-cyan-300",
    "277": "border-orange-400/30 text-orange-300",
    "278": "border-yellow-400/30 text-yellow-300"
};

export default function SubjectArtwork({ code, variant }) {
    const key = String(code).toUpperCase();
    const Icon = artworkBySubject[key] || BookOpen;
    const accent = colorBySubject[key] || "border-white/20 text-white";
    const academy = variant === "academy";
    const battle = variant === "battle";

    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            <div className={`absolute ${battle ? "-right-5 sm:-right-8" : "-right-5 sm:-right-10"} top-1/2 grid ${battle ? "h-40 w-40 sm:h-64 sm:w-64" : "h-32 w-32 sm:h-56 sm:w-56"} -translate-y-1/2 place-items-center rounded-full border ${accent} ${battle ? "opacity-40 group-hover:opacity-55" : academy ? "opacity-25 group-hover:opacity-35" : "opacity-25 group-hover:opacity-40"} transition-all duration-500 scale-90 sm:scale-100 group-hover:scale-105`}>
                <span className="absolute inset-4 rounded-full border border-current opacity-50"/>
                <span className="absolute inset-10 rounded-full border border-current opacity-35"/>
                <Icon className={`${battle ? "h-20 w-20 sm:h-32 sm:w-32" : "h-16 w-16 sm:h-28 sm:w-28"} drop-shadow-[0_0_18px_currentColor]`} strokeWidth={academy ? 1.5 : 1.15}/>
                <span className="absolute right-8 top-8 h-2.5 w-2.5 rounded-full bg-current shadow-[0_0_16px_currentColor]"/>
            </div>
            <span className={`absolute bottom-8 right-28 h-1.5 w-1.5 rounded-full bg-current opacity-50 ${accent.split(" ")[1]}`}/>
            <span className={`absolute right-16 top-9 h-1 w-1 rounded-full bg-current opacity-40 ${accent.split(" ")[1]}`}/>
        </div>
    );
}