import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";

export default function BattlePreparingScreen({ notice = "", onExit }) {
    const [slow, setSlow] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setSlow(true), 10000);
        return () => clearTimeout(timer);
    }, []);

    return <main className="battle-focus-screen grid min-h-[100dvh] w-full place-items-center px-4 py-8 text-center">
        <div>
            {!notice && <LoaderCircle size={34} className="mx-auto animate-spin text-orange-200 motion-reduce:animate-none" />}
            <h1 className="mt-4 text-xl font-extrabold text-white sm:text-2xl">{notice ? "ব্যাটল চালু নেই" : "প্রশ্ন প্রস্তুত হচ্ছে"}</h1>
            <p className="mt-2 text-xs text-zinc-400 sm:text-sm">{notice || (slow ? "সময় বেশি লাগছে। ফিরে গিয়ে আবার চেষ্টা করতে পারেন।" : "আর এক মুহূর্ত—তারপরই শুরু।")}</p>
            {onExit && (notice || slow) && <button type="button" onClick={onExit} className="mt-5 rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm font-semibold text-zinc-100">ফিরে যান</button>}
        </div>
    </main>;
}