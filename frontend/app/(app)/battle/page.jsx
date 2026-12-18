export const metadata = {
  title: "ব্যাটল অ্যারেনা — লাইভ প্রতিযোগিতা | Khelba",
  description:
    "SSC ও HSC শিক্ষার্থীদের জন্য রিয়েল-টাইম MCQ ব্যাটল। বন্ধুদের চ্যালেঞ্জ করুন, গ্লোবাল লিডারবোর্ডে উঠুন এবং ব্যাটল ব্যাজ জিতুন।",
  alternates: { canonical: "/battle" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
};

export default function Page() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Khelba Battle Arena",
          url: "https://khelba.me/battle",
          description:
            "শিক্ষার্থীদের জন্য লাইভ প্রশ্নোত্তর প্রতিযোগিতা — ম্যাচমেকিং, র‍্যাঙ্কিং, স্ট্রিক ও ব্যাজ সিস্টেম।",
          isPartOf: {
            "@type": "WebSite",
            name: "Khelba",
            url: "https://khelba.me",
          },
        }),
      }}
    />
  );
}