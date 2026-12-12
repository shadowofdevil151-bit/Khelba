"use client";
import RuleBookHeading from "../components/RuleBookHeading";
import BattleBadgesSection from "../components/BattleBadgesSection";
import AcademicLevelsSection from "../components/AcademicLevelsSection";
import CreatorDecreeSection from "../components/CreatorDecreeSection"; // <-- Import

export default function RuleBookPage() {
    return (
        <div className="mx-auto max-w-4xl -mx-4 px-2 sm:-mx-6 sm:px-4 lg:-mx-8 lg:px-6 py-2 sm:py-4">
            <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.08),transparent_50%),radial-gradient(ellipse_at_bottom,rgba(139,92,246,0.05),transparent_50%)]" />

            <RuleBookHeading />

            <div className="mt-6 sm:mt-10">
                <BattleBadgesSection />
            </div>

            <div className="mt-8 sm:mt-12">
                <AcademicLevelsSection />
            </div>

            {/* <-- Add the new section here */}
            <div className="mt-8 sm:mt-12">
                <CreatorDecreeSection />
            </div>
        </div>
    );
}