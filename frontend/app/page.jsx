import PublicHome from "@/features/public-home/PublicHome";

export const metadata = {
    title: { absolute: "Khelba — পড়াশোনা, অনুশীলন ও প্রতিযোগিতার প্ল্যাটফর্ম" },
    description: "Khelba বাংলাদেশের SSC ও HSC শিক্ষার্থীদের জন্য একটি শিক্ষামূলক প্ল্যাটফর্ম। বিষয়ভিত্তিক পড়াশোনা, অনুশীলন, নোটস এবং প্রতিযোগিতার মাধ্যমে নিজের শেখার যাত্রাকে এগিয়ে নিন।",
    alternates: {
        canonical: "/"
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true
        }
    },
    openGraph: {
        type: "website",
        locale: "bn_BD",
        siteName: "Khelba",
        title: "Khelba — পড়াশোনা, অনুশীলন ও প্রতিযোগিতার প্ল্যাটফর্ম",
        description: "Khelba বাংলাদেশের SSC ও HSC শিক্ষার্থীদের জন্য একটি শিক্ষামূলক প্ল্যাটফর্ম। বিষয়ভিত্তিক পড়াশোনা, অনুশীলন, নোটস এবং প্রতিযোগিতার মাধ্যমে নিজের শেখার যাত্রাকে এগিয়ে নিন।",
        url: "/",
        images: [{
            url: "/logo.webp",
            width: 780,
            height: 756,
            alt: "Khelba লোগো"
        }]
    },
    twitter: {
        card: "summary",
        title: "Khelba — পড়াশোনা, অনুশীলন ও প্রতিযোগিতার প্ল্যাটফর্ম",
        description: "Khelba বাংলাদেশের SSC ও HSC শিক্ষার্থীদের জন্য একটি শিক্ষামূলক প্ল্যাটফর্ম। বিষয়ভিত্তিক পড়াশোনা, অনুশীলন, নোটস এবং প্রতিযোগিতার মাধ্যমে নিজের শেখার যাত্রাকে এগিয়ে নিন।",
        images: ["/logo.webp"]
    }
};

export default function Home() {
    return <PublicHome/>;
}
