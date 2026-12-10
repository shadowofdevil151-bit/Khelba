"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, LayoutDashboard, Menu, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import InstallButton from "@/components/InstallButton"; // ✅ Added Import

const links = [
  { href: "/", label: "হোম" },
  { href: "#features", label: "ফিচারসমূহ" },
  { href: "#subjects", label: "বিষয়সমূহ" },
  { href: "#about", label: "আমাদের সম্পর্কে" }
];

export default function PublicNavbar() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[.07] bg-[#202020]/95 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between px-4 sm:px-7 lg:px-10">
        <Link href="/" aria-label="Khelba হোম" className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300">
          <Image src="/logo.webp" alt="" aria-hidden="true" width={42} height={42} priority className="h-10 w-10 rounded-xl object-cover" />
          <span className="font-serif text-lg font-semibold tracking-tight text-white">Khelba</span>
        </Link>
        <nav aria-label="প্রধান নেভিগেশন" className="hidden items-center gap-7 md:flex">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} className="text-sm text-paper/65 transition-colors hover:text-white focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300 motion-reduce:transition-none">
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2.5 md:flex">
          <InstallButton /> {/* ✅ Desktop Install Button */}
          {user ? (
            <>
              <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-paper/80 transition-colors hover:border-white/20 hover:bg-white/[.04] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 motion-reduce:transition-none">
                <LayoutDashboard size={16}/> ড্যাশবোর্ড
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-medium text-paper/75 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 motion-reduce:transition-none">লগ ইন</Link>
              <Link href="/register" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#4468c3] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#5579d1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-200 motion-reduce:transition-none">
                অ্যাকাউন্ট তৈরি করুন <ArrowRight size={15}/>
              </Link>
            </>
          )}
        </div>
        <button
          ref={menuButtonRef}
          type="button"
          aria-label={menuOpen ? "মেনু বন্ধ করুন" : "মেনু খুলুন"}
          aria-expanded={menuOpen}
          aria-controls="public-mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
          className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 text-paper/80 transition-colors hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 md:hidden motion-reduce:transition-none"
        >
          {menuOpen ? <X size={20}/> : <Menu size={20}/>}
        </button>
      </div>
      {menuOpen && (
        <nav id="public-mobile-menu" aria-label="মোবাইল নেভিগেশন" className="border-t border-white/[.07] bg-[#202020] px-4 pb-4 pt-3 md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {links.map(({ href, label }) => (
              <Link key={href} href={href} onClick={closeMenu} className="rounded-lg px-3 py-3 text-sm text-paper/80 transition-colors hover:bg-white/[.05] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 motion-reduce:transition-none">
                {label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-white/[.08] pt-3">
              <InstallButton className="w-full justify-center" /> {/* ✅ Mobile Menu Install Button */}
              <div className="grid grid-cols-2 gap-2">
                {user
                  ? <Link href="/dashboard" onClick={closeMenu} className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#4468c3] px-4 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-200"> <LayoutDashboard size={16}/> ড্যাশবোর্ড </Link>
                  : <>
                      <Link href="/login" onClick={closeMenu} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/10 px-3 text-sm font-medium text-paper/85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300">লগ ইন</Link>
                      <Link href="/register" onClick={closeMenu} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#4468c3] px-3 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-200">অ্যাকাউন্ট তৈরি</Link>
                    </>
                }
              </div>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}