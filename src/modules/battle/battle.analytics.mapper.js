const toId = (value) => value?.toString?.() || String(value || "");

const getMapValue = (value, key) => (
    value instanceof Map ? value.get(key) : value?.[key]
);

export const mapBattleAnalyticsHistory = (history, userId, opponents) => {
    const userKey = toId(userId);
    const opponentById = new Map(opponents.map((opponent) => [toId(opponent._id), opponent]));

    return history.map((match) => {
        const opponentId = (match.players || []).map(toId).find((id) => id !== userKey) || "";
        const opponent = opponentById.get(opponentId);
        const isBotOpponent = Boolean(match.isBot && toId(match.botuserid) === opponentId);
        const winnerId = toId(match.winner);
        const ownResult = match.player_results?.[userKey] || {};

        return {
            battleId: match.battleId,
            subjectCode: match.subject_code,
            chapter: match.chapter,
            outcome: winnerId === "DRAW"
                ? "draw"
                : winnerId === userKey ? "win" : "loss",
            ownScore: Number(getMapValue(match.scores, userKey)) || 0,
            opponentScore: Number(getMapValue(match.scores, opponentId)) || 0,
            correctAnswers: Number(ownResult.correctAnswers) || 0,
            answeredQuestions: Number(ownResult.answeredQuestions) || 0,
            accuracy: Number(ownResult.accuracy) || 0,
            isForfeit: Boolean(match.isForfeit),
            opponent: {
                userId: opponentId,
                username: isBotOpponent ? "Khelba Bot" : opponent?.username || "অজানা প্রতিপক্ষ",
                avatarUrl: opponent?.avatar?.url || null,
                badge: isBotOpponent
                    ? { hasBadge: false, code: null }
                    : opponent?.badge || { hasBadge: false, code: null },
                isBot: isBotOpponent
            },
            playedAt: match.finalizedAt || match.createdAt
        };
    });
};
