import PublicHome from "@/features/public-home/PublicHome";

export const metadata = {
  title: { absolute: "Khelba — পড়াশোনা, অনুশীলন ও ব্যাটল" },
  description: "SSC ও HSC শিক্ষার্থীদের জন্য MCQ ও CQ অনুশীলন, অধ্যায়ভিত্তিক নোট এবং শিক্ষামূলক ব্যাটল — সব এক জায়গায়।",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "EducationalOrganization",
            "name": "Khelba",
            "url": "https://khelba.me",
            "logo": "https://khelba.me/logo.webp",
            "description": "SSC ও HSC শিক্ষার্থীদের জন্য ডিজিটাল লার্নিং প্ল্যাটফর্ম।",
            "areaServed": {
              "@type": "Country",
              "name": "Bangladesh"
            }
          })
        }}
      />
      <PublicHome />
    </>
  );
}