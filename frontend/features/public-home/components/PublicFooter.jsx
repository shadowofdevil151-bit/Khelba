import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const links = [
    { href: "/features", label: "ফিচারসমূহ" },
    { href: "/#subjects", label: "বিষয়সমূহ" },
    { href: "/#about", label: "আমাদের সম্পর্কে" }
];

export default function PublicFooter() {
    return <footer className="bg-[#1d1d1d]">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">
            <div className="grid gap-8 sm:grid-cols-[1.4fr_.8fr_.8fr]">
                <div className="max-w-sm">
                    <Link href="/" aria-label="Khelba হোম" className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-indigo-300">
                        <Image src="/logo.webp" alt="" aria-hidden="true" width={36} height={36} className="h-9 w-9 rounded-lg object-cover" />
                        <span className="font-serif text-base font-semibold text-white">Khelba</span>
                    </Link>
                    <p className="mt-3 text-sm leading-6 text-paper/50">SSC ও HSC শিক্ষার্থীদের পড়াশোনা, অনুশীলন ও প্রতিযোগিতার একটি জায়গা।</p>
                </div>
                <div>
                    <h2 className="text-xs font-semibold text-white">ঘুরে দেখুন</h2>
                    <ul className="mt-3 space-y-2.5">
                        {links.map(({ href, label }) => <li key={href}><Link href={href} className="text-sm text-paper/55 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 motion-reduce:transition-none">{label}</Link></li>)}
                    </ul>
                </div>
                <div>
                    <h2 className="text-xs font-semibold text-white">আপনার অ্যাকাউন্ট</h2>
                    <ul className="mt-3 space-y-2.5">
                        <li><Link href="/login" className="text-sm text-paper/55 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 motion-reduce:transition-none">লগ ইন</Link></li>
                        <li><Link href="/register" className="inline-flex items-center gap-1.5 text-sm text-paper/55 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 motion-reduce:transition-none">অ্যাকাউন্ট তৈরি করুন <ArrowUpRight size={13} /></Link></li>
                    </ul>
                </div>
            </div>
            <div className="mt-8 flex flex-col gap-2 border-t border-white/[.08] pt-5 text-xs text-paper/40 sm:flex-row sm:items-center sm:justify-between">
                <span>© {new Date().getFullYear()} Khelba. সর্বস্বত্ব সংরক্ষিত।</span>
                <span>শিখুন · অনুশীলন করুন · এগিয়ে যান</span>
            </div>
        </div>
    </footer>;
}
