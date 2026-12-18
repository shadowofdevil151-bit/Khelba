// app/page.jsx
import HomeGate from "@/components/HomeGate";

export const metadata = {
    title: { absolute: "Khelba — পড়াশোনা, অনুশীলন ও ব্যাটল" },
    description:
        "SSC ও HSC শিক্ষার্থীদের জন্য MCQ ও CQ অনুশীলন, অধ্যায়ভিত্তিক নোট এবং শিক্ষামূলক ব্যাটল — সব এক জায়গায়।",
    // / is now a redirect-only route; the indexable landing page is /features
    robots: { index: false, follow: true },
};

export default function Home() {
    return <HomeGate />;
}