import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function useBattleAnalytics(phase) {
    const [battleAnalytics, setBattleAnalytics] = useState(null);
    const [battleAnalyticsLoading, setBattleAnalyticsLoading] = useState(phase === "idle");
    const [battleAnalyticsError, setBattleAnalyticsError] = useState("");
    const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0);

    useEffect(() => {
        if (phase !== "idle" && phase !== "finished") return undefined;
        let isCurrent = true;
        setBattleAnalyticsLoading(true);
        setBattleAnalyticsError("");
        api("/battle/analytics")
            .then((response) => {
                if (isCurrent) setBattleAnalytics(response.data);
            })
            .catch((requestError) => {
                if (isCurrent) setBattleAnalyticsError(requestError.message || "ব্যাটল পরিসংখ্যান লোড করা যায়নি।");
            })
            .finally(() => {
                if (isCurrent) setBattleAnalyticsLoading(false);
            });
        return () => { isCurrent = false; };
    }, [phase, analyticsRefreshKey]);

    return {
        analyticsRefreshKey,
        battleAnalytics,
        battleAnalyticsError,
        battleAnalyticsLoading,
        setAnalyticsRefreshKey
    };
}
