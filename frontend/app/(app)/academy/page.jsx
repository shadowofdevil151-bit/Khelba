import AcademyPage from "@/features/academy/pages/AcademyPage";

export const metadata = {
  title: "একাডেমি — MCQ ও CQ অনুশীলন | Khelba",
  description:
    "SSC ও HSC এর বিষয়ভিত্তিক MCQ ও সৃজনশীল (CQ) প্রশ্ন অনুশীলন করুন। অধ্যায় অনুযায়ী প্রস্তুতি, ভুল উত্তরের ব্যাখ্যা এবং অগ্রগতি ট্র্যাকিং — Khelba একাডেমি।",
  alternates: { canonical: "/academy" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Course",
            name: "Khelba Academy — SSC ও HSC অনুশীলন",
            description:
              "পদার্থবিজ্ঞান, রসায়ন, গণিত, জীববিজ্ঞান, উচ্চতর গণিত, আইসিটি, বাংলা, ইংরেজি, হিসাববিজ্ঞান, ব্যবসায় সংগঠন, অর্থনীতি সহ সকল বিষয়ের অধ্যায়ভিত্তিক MCQ ও CQ অনুশীলন।",
            provider: {
              "@type": "EducationalOrganization",
              name: "Khelba",
              url: "https://khelba.me",
            },
            educationalLevel: ["SSC", "HSC"],
            inLanguage: "bn",
          }),
        }}
      />
      <AcademyPage />
    </>
  );
}