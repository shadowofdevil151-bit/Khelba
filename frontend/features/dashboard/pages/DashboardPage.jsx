"use client";
import { useState } from "react";
import { Download, X, Share2, PlusSquare } from "lucide-react";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";

export default function InstallButton({ variant = "icon", className = "" }) {
  const { canInstall, isIOS, promptInstall } = useInstallPrompt();
  const [showIOSModal, setShowIOSModal] = useState(false);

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
      {variant === "icon" ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label="অ্যাপ ইনস্টল করুন"
          title="অ্যাপ ইনস্টল করুন"
          className={`relative grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[.04] text-paper/70 transition-colors hover:border-white/20 hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 ${className}`}
        >
          <Download size={16} strokeWidth={2} />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-400/20 bg-sky-400/[.08] px-4 py-2 text-sm font-semibold text-sky-100 transition hover:border-sky-400/40 hover:bg-sky-400/[.14] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 motion-reduce:transition-none ${className}`}
        >
          <Download size={15} />
          অ্যাপ ইনস্টল করুন
        </button>
      )}

      {showIOSModal && <IOSModal onClose={() => setShowIOSModal(false)} />}
    </>
  );
}

function IOSModal({ onClose }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center overflow-x-hidden overflow-y-auto bg-black/70 p-3 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="my-auto w-full min-w-0 max-w-sm max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border border-white/10 bg-[#2a2a2a] p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex min-w-0 items-start justify-between gap-3">
          <h2 className="min-w-0 break-words text-lg font-bold text-white">
            অ্যাপ ইনস্টল করুন
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
            aria-label="বন্ধ করুন"
          >
            <X size={18} />
          </button>
        </div>

        <p className="mt-3 break-words text-sm leading-6 text-zinc-300">
          আপনার iPhone বা iPad-এ Khelba অ্যাপ হিসেবে ব্যবহার করতে নিচের ধাপগুলো অনুসরণ করুন:
        </p>

        <ol className="mt-4 min-w-0 space-y-3 text-sm text-zinc-200">
          <li className="flex min-w-0 items-start gap-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-500/20 text-sky-300">
              ১
            </span>

            <span className="min-w-0 break-words">
              ব্রাউজারের নিচের{" "}
              <Share2 size={14} className="mx-1 inline-block text-sky-300" />
              (Share) বাটনে ট্যাপ করুন।
            </span>
          </li>

          <li className="flex min-w-0 items-start gap-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-500/20 text-sky-300">
              ২
            </span>

            <span className="min-w-0 break-words">
              নিচে স্ক্রল করে{" "}
              <PlusSquare size={14} className="mx-1 inline-block text-sky-300" />
              (Add to Home Screen) অপশনে ট্যাপ করুন।
            </span>
          </li>

          <li className="flex min-w-0 items-start gap-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sky-500/20 text-sky-300">
              ৩
            </span>

            <span className="min-w-0 break-words">
              ডান দিকের কোণায়{" "}
              <span className="font-bold text-white">Add</span> বাটনে ট্যাপ করে নিশ্চিত করুন।
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="primary mt-6 w-full"
        >
          বুঝেছি
        </button>
      </div>
    </div>
  );
}