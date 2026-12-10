import Link from "next/link";
import { WifiOff, RefreshCw } from "lucide-react";

export const metadata = {
  title: "অফলাইন | Khelba",
};

export default function OfflinePage() {
  return (
    <main className="grid min-h-[100dvh] place-items-center bg-[#202020] px-5 text-center">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#2a2a2a] p-8 shadow-2xl">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
          <WifiOff size={32} />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-white">ইন্টারনেট সংযোগ নেই</h1>
        <p className="mt-3 text-sm leading-7 text-paper/65">
          মনে হচ্ছে আপনার ডিভাইসটি অফলাইনে আছে। ইন্টারনেট সংযোগ পরীক্ষা করুন অথবা পেজটি রিফ্রেশ করুন।
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="primary flex items-center justify-center gap-2"
          >
            <RefreshCw size={16} />
            আবার চেষ্টা করুন
          </button>
          <Link href="/" className="ghost">
            হোম পেজে ফিরুন
          </Link>
        </div>
      </div>
    </main>
  );
}