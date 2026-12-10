import { sscSubjects } from "@/data/SSC";
import { hscSubjects } from "@/data/HSC";
import academicInteractions from "@/data/academic-interaction.json";
import PublicHomeAuthGate from "@/features/public-home/components/PublicHomeAuthGate";
import HomeHero from "@/features/public-home/components/HomeHero";
import {
    FeaturesSection,
    FinalCTASection,
    HowItWorksSection,
    ProductPreviewSection,
    SubjectExplorerSection
} from "@/features/public-home/components/HomeSections";
import PublicFooter from "@/features/public-home/components/PublicFooter";
import PublicNavbar from "@/features/public-home/components/PublicNavbar";

export default function PublicHome() {
    const featuredSubject = sscSubjects.find((subject) => subject.shortCode === "PHY") || sscSubjects[0];
    const featuredChapter = featuredSubject?.papers?.[0]?.chapters?.[0];
    const featuredDialogues = new Set([
        "তুমি একটু চেষ্টা করলেই সব পেরে যাবে, বিশ্বাস রাখো নিজের ওপর।",
        "তুমি চাইলে অনেক কিছু করতে পারো, শুধু শুরুটা ঠিকমতো করো।",
        "নিজের ওপর ভরসা রাখো, তুমি পারবেই।"
    ]);
    const companionChoices = academicInteractions.flatMap((character) => {
        if (typeof character?.imageUrl !== "string" || !character.imageUrl.trim()) return [];
        return (character.dialogues || [])
            .filter((dialogue) => featuredDialogues.has(dialogue))
            .map((dialogue) => ({ imageUrl: character.imageUrl, dialogue }));
    });

    return (
        <PublicHomeAuthGate>
            <a href="#main-content" className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
                মূল কনটেন্টে যান
            </a>
            <PublicNavbar />
            <main id="main-content">
                <HomeHero subject={featuredSubject} chapter={featuredChapter} companionChoices={companionChoices} />
                <FeaturesSection />
                <SubjectExplorerSection sscSubjects={sscSubjects} hscSubjects={hscSubjects} />
                <HowItWorksSection />
                <ProductPreviewSection subject={featuredSubject} chapter={featuredChapter} />
                <FinalCTASection />
            </main>
            <PublicFooter />
        </PublicHomeAuthGate>
    );
}