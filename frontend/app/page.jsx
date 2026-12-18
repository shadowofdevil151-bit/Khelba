import PublicHome from "@/features/public-home/PublicHome";

export const metadata = {
  title: { absolute: "Khelba — পড়াশোনা, অনুশীলন ও ব্যাটল" },
  description:
    "SSC ও HSC শিক্ষার্থীদের জন্য MCQ ও CQ অনুশীলন, অধ্যায়ভিত্তিক নোট এবং লাইভ ব্যাটল — সব এক জায়গায়।",
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export default function Home() {
  return <PublicHome />;
}