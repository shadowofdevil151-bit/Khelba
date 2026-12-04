import BattlePage from "@/features/battle/pages/BattlePage";

export default function BattleChaptersPage({ params }) {
    return <BattlePage routeView="chapters" routeSubjectCode={params.subject}/>;
}
