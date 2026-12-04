import { LoaderCircle } from "lucide-react";

export default function BattlePreparingScreen() {
    return <main className="battle-focus-screen grid min-h-[100dvh] w-full place-items-center px-4 py-8 text-center">
        <div>
            <LoaderCircle size={34} className="mx-auto animate-spin text-orange-200 motion-reduce:animate-none"/>
            <h1 className="mt-4 text-xl font-extrabold text-white sm:text-2xl">প্রশ্ন প্রস্তুত হচ্ছে</h1>
            <p className="mt-2 text-xs text-zinc-400 sm:text-sm">আর এক মুহূর্ত—তারপরই শুরু।</p>
        </div>
    </main>;
}
