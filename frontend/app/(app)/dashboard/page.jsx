import DashboardPage from "@/features/dashboard/pages/DashboardPage";

export const dynamic = "force-dynamic";

export const metadata = {
  title: { absolute: "Khelba — ড্যাশবোর্ড, একাডেমি ও ব্যাটল" },
  description:
    "SSC ও HSC শিক্ষার্থীদের জন্য MCQ ও CQ অনুশীলন, অধ্যায়ভিত্তিক নোট এবং শিক্ষামূলক ব্যাটল — সব এক জায়গায়। আপনার অগ্রগতি ট্র্যাক করুন।",
  alternates: { canonical: "/dashboard" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: "Khelba Dashboard",
            url: "https://khelba.me/dashboard",
            description:
              "শিক্ষার্থীদের ব্যাটল পয়েন্ট, লিডারবোর্ড র‍্যাঙ্ক, স্ট্রিক এবং MCQ/CQ অগ্রগতির ড্যাশবোর্ড।",
            isPartOf: {
              "@type": "WebSite",
              name: "Khelba",
              url: "https://khelba.me",
            },
          }),
        }}
      />
      <DashboardPage />
    </>
  );
}