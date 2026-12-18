import DashboardPage from "@/features/dashboard/pages/DashboardPage";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "ড্যাশবোর্ড — আপনার অগ্রগতি | Khelba",
  description:
    "SSC ও HSC শিক্ষার্থীদের ব্যাটল রেটিং, গ্লোবাল র‍্যাঙ্ক, পড়ার স্ট্রিক এবং একাডেমিক অগ্রগতি এক নজরে দেখুন — Khelba ড্যাশবোর্ড।",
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