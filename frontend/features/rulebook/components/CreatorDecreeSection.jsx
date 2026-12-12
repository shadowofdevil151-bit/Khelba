"use client";

export default function CreatorDecreeSection() {
    return (
        <section className="relative overflow-hidden rounded-3xl border border-rose-500/20 bg-gradient-to-br from-[#1a0505] via-[#0a0000] to-[#150505] p-5 sm:p-10 shadow-[0_0_40px_rgba(244,63,94,0.15)]">
            {/* Ambient background glows */}
            <div className="pointer-events-none absolute inset-0">
                <div className="absolute -left-20 top-10 h-64 w-64 rounded-full bg-rose-600/20 blur-[100px]" />
                <div className="absolute -right-20 bottom-10 h-64 w-64 rounded-full bg-amber-600/10 blur-[100px]" />
            </div>

            {/* Section header */}
            <div className="relative mb-6 text-center">
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-rose-300/70 sm:text-xs">
                    Chapter III
                </p>
                <h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">
                    The Harsh Truth
                </h2>
                <p className="mt-2 text-xs text-white/50 sm:text-sm">
                    অ্যারেনার কঠিন সত্য · The Reality of the Arena
                </p>
            </div>

            <div className="relative space-y-5 rounded-2xl border border-white/10 bg-black/40 p-5 sm:p-8 backdrop-blur-sm">

                {/* Rule of Completion */}
                <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-4 sm:p-5">
                    <h3 className="flex items-center gap-2 text-base font-bold text-cyan-200 sm:text-lg">
                        <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                        অধ্যায় সম্পন্ন হওয়ার চূড়ান্ত নিয়ম
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-white/80 sm:text-base">
                        একটি অধ্যায় তখনই <span className="font-bold text-emerald-300">সম্পন্ন (Complete)</span> হিসেবে গণ্য হবে, যখন তুমি সেই অধ্যায়ের <span className="font-bold text-sky-300">সবগুলো MCQ</span> এবং <span className="font-bold text-fuchsia-300">সবগুলো Unique CQ</span> শেষ করবে। (যদি তাদের অস্তিত্ব থাকে)।
                    </p>
                </div>

                {/* The Ego Speech */}
                <div className="space-y-4">
                    {/* Provocation & Ego Hit */}
                    <p className="text-sm leading-8 text-white/80 sm:text-base sm:leading-9">
                        আয়নায় নিজের দিকে তাকাও। তুমি কি সত্যিই পড়ছো, নাকি শুধু পড়ার ভান করছো? এই <span className="font-bold text-cyan-300">AI</span> এর যুগে বাংলাদেশের এই মুখস্থ বিদ্যার আসলে কোনো দাম নেই। তুমি পড়ছো শুধু একটা কাগজের টুকরোর জন্য, এই ভাঙা সিস্টেমের কাছে হার মানার জন্য।
                    </p>

                    {/* The Practical Roadmap */}
                    <p className="text-sm leading-8 text-white/80 sm:text-base sm:leading-9">
                        বই খোলো, একটা <span className="font-bold text-amber-300">chapter</span> পড়ো, তারপর এসে এখানে <span className="font-bold text-emerald-300">practice</span> করো। কোথাও আটকে গেলে? <span className="font-bold text-sky-300">Notes</span> আছে তোমার জন্য। যদি তুমি কয়েক ঘণ্টার <span className="font-bold text-rose-300">pain</span> সহ্য করে দ্রুত পড়া শেষ করতে পারো, তাহলে বাকি সময়টা তুমি <span className="font-bold text-violet-300">enjoy</span> করতে পারবে, অথবা আরও অনেক কিছু করতে পারবে।
                    </p>

                    {/* MCQ vs CQ Reality */}
                    <p className="text-sm leading-8 text-white/80 sm:text-base sm:leading-9">
                        এখানে <span className="font-bold text-sky-300">MCQ</span> প্র্যাকটিস করা বাচ্চাদের খেলার মতো সহজ। কিন্তু <span className="font-bold text-rose-300">CQ</span>? CQ এর জন্য তোমাকে প্রতিটা <span className="font-bold text-fuchsia-300">Unique CQ</span> নিজে হাতে লিখে, বা অন্তত মাথা খাটিয়ে পড়ে শেষ করতে হবে। তারপর যাবে অতিরিক্ত CQ এর পেছনে, আসল মাস্টারি অর্জনের জন্য।
                    </p>

                    {/* Apology for Math/Accounting/Finance */}
                    <p className="text-sm leading-8 text-white/70 sm:text-base sm:leading-9 italic">
                        আর হ্যাঁ, <span className="text-orange-300 not-italic font-semibold">Math, Accounting, Finance</span>—এই সাবজেক্টগুলোর CQ এর উত্তরগুলোতে হয়তো কিছু ভুল থেকে যেতে পারে। আমাদের পক্ষ থেকে তার জন্য দুঃখিত। আমরা খুব শীঘ্রই সেগুলো ঠিক করে ফেলব।
                    </p>

                    {/* The Immortal Challenge */}
                    <p className="text-sm leading-8 text-white/80 sm:text-base sm:leading-9">
                        যদি তুমি এই অ্যারেনায় <span className="font-bold text-violet-300">Immortal</span> লেভেলে পৌঁছাতে পারো, তাহলে বুঝবে তোমার ভেতরে <span className="font-bold text-yellow-300">GPA-5</span> আনার ক্ষমতা আছে। Maybe...
                    </p>
                </div>

                {/* Divider */}
                <div className="flex items-center gap-3 py-2">
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-rose-500/50 to-transparent" />
                    <span className="text-rose-400 text-[10px] font-bold tracking-[0.25em] sm:text-xs">THE CREATOR'S DECREE</span>
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-rose-500/50 to-transparent" />
                </div>

                {/* Final Quote with Aura/Glow */}
                <blockquote className="relative mt-2 rounded-2xl border border-amber-400/30 bg-gradient-to-br from-amber-500/10 via-transparent to-rose-500/10 p-6 text-center shadow-[0_0_40px_rgba(251,191,36,0.15)] sm:p-8">
                    <p
                        className="text-lg font-black leading-relaxed text-white sm:text-2xl"
                        style={{ textShadow: "0 0 15px rgba(251, 191, 36, 0.6), 0 0 30px rgba(244, 63, 94, 0.4)" }}
                    >
                        "পরিশ্রম করলেই যে সাফল্য আসবে, তার কোনো নিশ্চয়তা নেই।<br />
                        <span className="text-amber-300">কিন্তু পরিশ্রম না করলেই যে ব্যর্থতা আসবে,</span><br />
                        তার <span className="text-rose-400">শতভাগ নিশ্চয়তা</span> আছে।"
                    </p>
                    <footer className="mt-4 text-sm font-bold tracking-wider text-rose-300/80 sm:text-base">
                        — খেলবা-র সৃষ্টা
                    </footer>
                </blockquote>
            </div>
        </section>
    );
}