import RuleBookPage from "@/features/rulebook/pages/RuleBookPage";

export const metadata = {
  title: "RuleBook — Khelba",
  description: "জানুন Khelba-র ব্যাটল ব্যাজ এবং একাডেমিক লেভেলের নিয়মকানুন।",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true }
  }
};

export default function Page() {
  return <RuleBookPage />;
}