import BattlePage from "@/features/battle/pages/BattlePage";

export default function BattleMatchPage({ params }) {
    return <BattlePage routeView="match" routeBattleId={params.battleId}/>;
}
