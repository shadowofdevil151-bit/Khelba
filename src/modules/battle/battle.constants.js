export const BATTLE_EVENTS = Object.freeze({
    SUBMIT_ANSWER: "SUBMIT_ANSWER",
    CANCEL_MATCHMAKING: "CANCEL_MATCHMAKING",
    MATCHMAKING_CANCELLED: "MATCHMAKING_CANCELLED",
    QUIT_BATTLE: "QUIT_BATTLE",
    STARTING_BATTLE: "STARTING_BATTLE",
    NO_OPPONENT_FOUND: "NO_OPPONENT_FOUND",
    NEXT_QUESTION: "NEXT_QUESTION",
    PLAYER_ANSWERED: "PLAYER_ANSWERED",
    SEND_CHAT_MESSAGE: "SEND_CHAT_MESSAGE",
    CHAT_MESSAGE: "CHAT_MESSAGE",
    DISPLAY_TYPING: "display_typing",
    CHAT_CONFIG: "CHAT_CONFIG",
    FINALIZE_BATTLE: "FINALIZE_BATTLE",
    FORFEITING_BATTLE: "FORFEITING_BATTLE",
    ROUND_TIMEOUT: "ROUND_TIMEOUT",
    USER_DISCONNECTED: "USER_DISCONNECTED",
    USER_RECONNECTED: "USER_RECONNECTED",
    BATTLE_STATE_SNAPSHOT: "BATTLE_STATE_SNAPSHOT",
    BATTLE_ERROR: "BATTLE_ERROR"
});

export const BATTLE_JOBS = Object.freeze({
    NO_OPPONENT_FOUND: "no_opp_found",
    MATCHUP_WITH_BOT: "matchup_with_bot",
    NEXT_QUESTION: "next_question",
    ROUND_TIMEOUT: "round_timeout",
    BOT_SUBMIT_ANSWER: "bot_submit_answer",
    BOT_CHAT: "bot_chat",
    BOT_CHAT_SEND: "bot_chat_send",
    FORFEIT_BATTLE: "forfeit_battle",
    FINALIZE_BATTLE: "finalize_battle"
});

export const BATTLE_TTL_SECONDS = Object.freeze({
    BOT_MATCH_MIN_DELAY: 2,
    BOT_MATCH_MAX_DELAY: 15,
    BATTLE_START_DELAY: 3,
    USER_BATTLE_LOCK: 15 * 60,
    USER_IN_BATTLE: 15 * 60,
    USER_SOCKET_ID: 15 * 60,
    MATCHMAKING_CANCEL: 5 * 60,
    JOB_ID: 60 * 60,
    BATTLE_OPPONENT: 65,
    BATTLE_STATE: 60 * 60,
    FORFEIT_DELAY: 15,
    ROUND_TURN_DELAY: 2,
    ROUND_TIMEOUT: 45,
    BOT_ANSWER_MIN_DELAY: 4,
    BOT_ANSWER_MAX_DELAY: 20
});

export const BATTLE_CHAT = Object.freeze({
    RATE_LIMIT: 40,
    RATE_WINDOW_SECONDS: 60,
    MAX_MESSAGE_LENGTH: 500,
    HISTORY_LIMIT: 100
});

export const BATTLE_BOT_CHAT = Object.freeze({
    // REDUCED: Only 10% of bots will even have the "talkative" personality trait
    TALKATIVE_CHANCE_PERCENT: 10, 
    
    MAX_REPLY_LENGTH: 80,
    MIN_REPLY_WORDS: 1,
    MAX_REPLY_WORDS: 4,
    
    // SLASHED: If user spams, bot shuts up completely.
    // Turn 1: 40%, Turn 2: 20%, Turn 3: 10%, Turn 4+: 0%
    REACTIVE_REPLY_CHANCES_PERCENT: Object.freeze([30, 20, 10, 5, 1, 1, 1, 1, 0, 0, 0, 0]),
    
    // REDUCED: Absolute floor is 0. If they message 12+ times, bot will NEVER reply.
    REACTIVE_REPLY_FLOOR_PERCENT: 0, 
    
    REACTIVE_DELAY_MIN_INCREASE_PER_TURN_MS: 250,
    REACTIVE_DELAY_MAX_INCREASE_PER_TURN_MS: 700,
    REACTIVE_DELAY_MAX_ADDITIONAL_MS: 7000,
    
    // SLASHED: Reduced proactive chat chances (bot talking on its own)
    PROACTIVE_CHANCES_PERCENT: Object.freeze({
        opening: 5,         // Was 8
        "mid-game": 2,      // Was 5
        "final-question": 5, // Was 8
        "round-result": 15  // Was 35 -> slashed to 15
    }),
    
    READ_DELAY_MIN_MS: 1500,
    READ_DELAY_MAX_MS: 3000,
    READ_DELAY_PER_CHARACTER_MS: 10,
    TYPING_MIN_MS: 800,
    TYPING_BASE_MS: 500,
    TYPING_PER_CHARACTER_MS: 45,
    TYPING_MAX_MS: 3000,
    CHAT_PENDING_TTL_SECONDS: 15,
    PROACTIVE_MIN_DELAY_MS: 2500,
    PROACTIVE_MAX_DELAY_MS: 7000
});

export const BATTLE_FORFEIT = Object.freeze({
    WINDOW_SECONDS: 60 * 60,
    LIMIT: 5,
    RESTRICTION_SECONDS: 30 * 60,
    POINT_PENALTY: 10
});

export const BATTLE_QUESTION_COUNT = 15;
export const BATTLE_ANSWER_KEYS = Object.freeze(["ক", "খ", "গ", "ঘ"]);
export const BATTLE_TIMEZONE = "Asia/Dhaka";
export const BATTLE_BOT_POOL_KEY = "battle:bots:available";
export const BATTLE_USER_KEY_PREFIX = "battle:user:";