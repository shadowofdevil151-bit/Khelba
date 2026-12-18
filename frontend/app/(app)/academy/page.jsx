import AcademyPage from "@/features/academy/pages/AcademyPage";

export const metadata = {
  title: "একাডেমি — MCQ ও CQ অনুশীলন | Khelba",
  description: "SSC ও HSC এর বিষয়ভিত্তিক MCQ ও সৃজনশীল (CQ) প্রশ্ন অনুশীলন করুন। অধ্যায় অনুযায়ী প্রস্তুতি নিন এবং নিজের অগ্রগতি ট্র্যাক করুন।",
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
};

export default function Page() {
  return (
    <>
      <AcademyPage />
      <section className="mt-8 border-t border-white/10 pt-6 text-zinc-400 text-sm leading-relaxed max-w-4xl mx-auto px-4">
        <h2 className="text-xl font-bold text-white mb-3">SSC ও HSC একাডেমি — বিষয়ভিত্তিক অনুশীলন</h2>
        <p className="mb-3">
          Khelba একাডেমি হলো বাংলাদেশের মাধ্যমিক (SSC) ও উচ্চমাধ্যমিক (HSC) শিক্ষার্থীদের জন্য একটি সম্পূর্ণ ডিজিটাল অনুশীলন প্ল্যাটফর্ম। এখানে আপনি পদার্থবিজ্ঞান, রসায়ন, গণিত, জীববিজ্ঞান, উচ্চতর গণিত, আইসিটি, হিসাববিজ্ঞান, ব্যবসায় সংগঠন, অর্থনীতি, বাংলা, ইংরেজি সহ সকল বিষয়ের অধ্যায়ভিত্তিক MCQ এবং সৃজনশীল (CQ) প্রশ্নের সমাধান করতে পারবেন।
        </p>
        <p>
          আমাদের ইন্টারেক্টিভ কুইজ সিস্টেম আপনাকে তাৎক্ষণিক ফলাফল, ভুল উত্তরের ব্যাখ্যা এবং অধ্যায়ভিত্তিক অগ্রগতির রিপোর্ট প্রদান করে। নিয়মিত অনুশীলনের মাধ্যমে আপনার দুর্বল বিষয়গুলো চিহ্নিত করুন এবং পরীক্ষার প্রস্তুতিকে শক্তিশালী করুন।
        </p>
      </section>
    </>
  );
}