"use client";
import { useState } from "react";
import { Download, X, Share2, PlusSquare } from "lucide-react";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";

export default function InstallBanner() {
  const { canInstall, isIOS, promptInstall } = useInstallPrompt();
  const [showIOSModal, setShowIOSModal] = useState(false);

  // If the app is already installed or the browser doesn't support it, hide the banner
  if (!canInstall) return null;

  const handleClick = () => {
    if (isIOS) {
      setShowIOSModal(true);
    } else {
      promptInstall();
    }
  };

  return (
    <>
      {/* Floating Top-Center Banner */}
      <div className="fixed top-[76px] left-1/2 z-40 -translate-x-1/2 transform animate-in fade-in slide-in-from-top-4 duration-500">
        <button
          type="button"
          onClick={handleClick}
          className="flex items-center gap-2 rounded-full border border-sky-400/20 bg-[#1a1d24]/90 px-4 py-2 text-sm font-semibold text-sky-100 shadow-lg shadow-sky-900/20 backdrop-blur-md transition hover:border-sky-400/40 hover:bg-[#20242e]"
        >
          <Download size={16} className="text-sky-400" />
          <span>অ্যাপ ইনস্টল করুন</span>
        </button>
      </div>

      {/* iOS Instructional Modal */}
      {showIOSModal && (
        <div 
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowIOSModal(false)}
        >
          <div 
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#2a2a2a] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold text-white">অ্যাপ ইনস্টল করুন</h2>
              <button 
                onClick={() => setShowIOSModal(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-3 text-sm leading-6 text-zinc-300">
              আপনার iPhone বা iPad-এ Khelba অ্যাপ হিসেবে ব্যবহার করতে নিচের ধাপগুলো অনুসরণ করুন:
            </p>
            <ol className="mt-4 space-y-3 text-sm text-zinc-200">
              <li className="flex items-start gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-500/20 text-sky-300">১</span>
                <span>ব্রাউজারের নিচের <Share2 size={14} className="inline-block mx-1 text-sky-300" /> (Share) বাটনে ট্যাপ করুন।</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-500/20 text-sky-300">২</span>
                <span>নিচে স্ক্রল করে <PlusSquare size={14} className="inline-block mx-1 text-sky-300" /> (Add to Home Screen) অপশনে ট্যাপ করুন।</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-500/20 text-sky-300">৩</span>
                <span>ডান দিকের কোণায় <span className="font-bold text-white">Add</span> বাটনে ট্যাপ করে নিশ্চিত করুন।</span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="primary mt-6 w-full"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}
    </>
  );
}