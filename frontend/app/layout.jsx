import { Anek_Bangla, Inter } from "next/font/google";
import "./globals.css";
import "katex/dist/katex.min.css";
import { AuthProvider } from "@/contexts/AuthProvider";

const inter = Inter({
    subsets: ["latin"],
    variable: "--font-inter",
    weight: ["400", "500", "600", "700", "800"],
});

const bangla = Anek_Bangla({
    subsets: ["bengali"],
    variable: "--font-bengali-numbers",
    weight: ["400", "500", "600", "700"],
});

export const metadata = {
    metadataBase: new URL("https://khelba.me"),
    title: {
        default: "Khelba — পড়াশোনা, অনুশীলন ও ব্যাটল",
        template: "%s | Khelba"
    },
    description: "MCQ ও সৃজনশীল প্রশ্ন অনুশীলন, অধ্যায়ভিত্তিক নোট এবং শিক্ষামূলক ব্যাটলের মাধ্যমে পড়াশোনায় এগিয়ে যান।",
    applicationName: "Khelba",
    category: "education",
    keywords: [
        "Khelba",
        "বাংলা MCQ",
        "SSC প্রস্তুতি",
        "HSC প্রস্তুতি",
        "সৃজনশীল প্রশ্ন",
        "পরীক্ষার প্রস্তুতি",
        "অধ্যায়ভিত্তিক নোট",
        "শিক্ষামূলক কুইজ",
        "লাইভ ব্যাটল"
    ],
    authors: [{ name: "Khelba Team" }],
    creator: "Khelba",
    publisher: "Khelba",
    openGraph: {
        type: "website",
        locale: "bn_BD",
        siteName: "Khelba",
        title: "Khelba — পড়াশোনা, অনুশীলন ও ব্যাটল",
        description: "MCQ ও সৃজনশীল প্রশ্ন অনুশীলন, অধ্যায়ভিত্তিক নোট এবং শিক্ষামূলক ব্যাটলের মাধ্যমে পড়াশোনায় এগিয়ে যান।",
        images: [{ url: "/logo.webp", width: 780, height: 756, alt: "Khelba লোগো" }]
    },
    twitter: {
        card: "summary",
        title: "Khelba — পড়াশোনা, অনুশীলন ও ব্যাটল",
        description: "MCQ ও সৃজনশীল প্রশ্ন অনুশীলন, অধ্যায়ভিত্তিক নোট এবং শিক্ষামূলক ব্যাটলের মাধ্যমে পড়াশোনায় এগিয়ে যান।",
        images: ["/logo.webp"]
    },
    icons: {
        icon: [{ url: "/logo.webp", type: "image/webp" }],
        shortcut: "/logo.webp",
        apple: [{ url: "/logo.webp", type: "image/webp" }]
    },
    // ✅ Root default: NO INDEX (protects authenticated routes)
    // Individual pages (/, /features, /login, /register) override this.
    robots: {
        index: false,
        follow: true,
        googleBot: { index: false, follow: true }
    },
    referrer: "strict-origin-when-cross-origin",
    formatDetection: { email: false, address: false, telephone: false }
};

export const viewport = {
    width: "device-width",
    initialScale: 1,
    maximumScale: 5,
    userScalable: true,
    viewportFit: "cover",
    themeColor: "#202020",
};

export default function RootLayout({ children }) {
    return (
        <html lang="bn-BD">
            <body className={`${inter.variable} ${bangla.variable}`}>
                <AuthProvider>{children}</AuthProvider>
            </body>
        </html>
    );
}