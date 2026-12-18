import DashboardPage from "@/features/dashboard/pages/DashboardPage";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "ড্যাশবোর্ড — আপনার অগ্রগতি | Khelba",
  description: "আপনার ব্যাটল রেটিং, স্ট্রিক, এবং একাডেমিক অগ্রগতি এক নজরে দেখুন। Khelba ড্যাশবোর্ডে আপনার লার্নিং জার্নি ট্র্যাক করুন।",
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
};

export default function Page() {
  return (
    <>
      <DashboardPage />
      <section className="mt-8 border-t border-white/10 pt-6 text-zinc-400 text-sm leading-relaxed max-w-4xl mx-auto px-4">
        <h2 className="text-xl font-bold text-white mb-3">Khelba ড্যাশবোর্ড — আপনার লার্নিং হাব</h2>
        <p className="mb-3">
          Khelba ড্যাশবোর্ড হলো আপনার ব্যক্তিগত শিক্ষামূলক কমান্ড সেন্টার। এখানে আপনি আপনার গ্লোবাল লিডারবোর্ড র‍্যাঙ্ক, ব্যাটল পয়েন্ট, এবং টানা পড়ার স্ট্রিক (Streak) ট্র্যাক করতে পারবেন। 
        </p>
        <p>
          আপনার একাডেমিক অগ্রগতি, বিষয়ভিত্তিক নির্ভুলতা এবং সাম্প্রতিক ব্যাটলের ফলাফল সবই এখানে রিয়েল-টাইমে আপডেট হয়। নিয়মিত ড্যাশবোর্ড চেক করুন এবং নিজের লক্ষ্যের দিকে এগিয়ে যান।
        </p>
      </section>
    </>
  );
}