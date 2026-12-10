import PublicHome from "@/features/public-home/PublicHome";

export const metadata = {
    title: { absolute: "Khelba — পড়াশোনা, অনুশীলন ও প্রতিযোগিতার প্ল্যাটফর্ম" },
    description: "Khelba বাংলাদেশের SSC ও HSC শিক্ষার্থীদের জন্য একটি শিক্ষামূলক প্ল্যাটফর্ম। বিষয়ভিত্তিক পড়াশোনা, অনুশীলন, নোটস এবং প্রতিযোগিতার মাধ্যমে নিজের শেখার যাত্রাকে এগিয়ে নিন।",
    alternates: { canonical: "/" },
    robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true }
    },
    openGraph: {
        type: "website",
        locale: "bn_BD",
        siteName: "Khelba",
        title: "Khelba — পড়াশোনা, অনুশীলন ও প্রতিযোগিতার প্ল্যাটফর্ম",
        description: "Khelba বাংলাদেশের SSC ও HSC শিক্ষার্থীদের জন্য একটি শিক্ষামূলক প্ল্যাটফর্ম। বিষয়ভিত্তিক পড়াশোনা, অনুশীলন, নোটস এবং প্রতিযোগিতার মাধ্যমে নিজের শেখার যাত্রাকে এগিয়ে নিন।",
        url: "/",
        images: [{ url: "/logo.webp", width: 780, height: 756, alt: "Khelba লোগো" }]
    },
    twitter: {
        card: "summary",
        title: "Khelba — পড়াশোনা, অনুশীলন ও প্রতিযোগিতার প্ল্যাটফর্ম",
        description: "Khelba বাংলাদেশের SSC ও HSC শিক্ষার্থীদের জন্য একটি শিক্ষামূলক প্ল্যাটফর্ম।",
        images: ["/logo.webp"]
    },
    other: {
        "json-ld": JSON.stringify({
            "@context": "https://schema.org",
            "@type": "EducationalOrganization",
            "name": "Khelba",
            "alternateName": "খেলবা",
            "url": "https://khelba.me",
            "logo": "https://khelba.me/logo.webp",
            "description": "SSC ও HSC শিক্ষার্থীদের জন্য পড়াশোনা, অনুশীলন ও প্রতিযোগিতার প্ল্যাটফর্ম",
            "areaServed": {
                "@type": "Country",
                "name": "Bangladesh"
            },
            "audience": {
                "@type": "EducationalAudience",
                "educationalRole": "student"
            },
            "hasOfferCatalog": {
                "@type": "OfferCatalog",
                "name": "Khelba Features",
                "itemListElement": [
                    {
                        "@type": "Offer",
                        "itemOffered": {
                            "@type": "Course",
                            "name": "একাডেমি — MCQ ও CQ অনুশীলন",
                            "description": "বিষয় ও অধ্যায়ভিত্তিক পড়াশোনা এবং MCQ/CQ অনুশীলন"
                        }
                    },
                    {
                        "@type": "Offer",
                        "itemOffered": {
                            "@type": "Course",
                            "name": "ব্যাটল — লাইভ প্রতিযোগিতা",
                            "description": "বন্ধুদের সাথে রিয়েল-টাইম MCQ ব্যাটল"
                        }
                    },
                    {
                        "@type": "Offer",
                        "itemOffered": {
                            "@type": "LearningResource",
                            "name": "নোটস — অধ্যায়ভিত্তিক নোট",
                            "description": "SSC ও HSC-র অধ্যায়ভিত্তিক শিক্ষামূলক নোট"
                        }
                    }
                ]
            }
        })
    }
};

export default function Home() {
    return <PublicHome />;
}