import crypto from "crypto";
import { securityConfig } from "../config/env.js";

export const CACHE_KEYS = {
    BLACKLIST_TOKEN: (token) =>
        `blacklist:${crypto.createHash("sha256").update(token).digest("hex")}`,
    PASSWORD_RESET_TOKEN: (hashedToken) =>
        `auth:reset-token:${hashedToken}`,
    PASSWORD_RESET_RATE_LIMIT: (userId) =>
        `auth:password-reset-limit:${userId}`,
    EMAIL_VERIFICATION_RATE_LIMIT: (email) =>
        `auth:email-verification-limit:${email}`,
    EMAIL_VERIFICATION_TOKEN: (hashedToken) =>
        `auth:email-verification:${hashedToken}`,
    AUTH_USER: (userId) => `auth:user:${userId}`,
    LEADERBOARD_TOP: (limit) => `lb:top:${limit}`,
    LEADERBOARD_ME: (userId) => `lb:me:${userId}`,
    ACADEMIC_SUMMARY: (userId, scopeHash) => `acad:summary:${userId}:${scopeHash}`,
    USER_FRIENDS: (userId) => `user:friends:${userId}`,
    
    // 🚀 TIER-5 RESULT-DTO CACHE ADDITIONS
    USER_PROFILE: (userId) => `user:profile:${userId}`,
    ACADEMIC_REPORT: (userId, subjectCode) => `acad:report:${userId}:${subjectCode}`,
    BATTLE_ANALYTICS: (userId) => `battle:analytics:${userId}`,
};

export const CACHE_TTL = {
    BLACKLIST_TOKEN: securityConfig.tokens.accessTokenExpiry,
    PASSWORD_RESET_TOKEN: 60 * 15,
    PASSWORD_RESET_RATE_LIMIT: 60,
    EMAIL_VERIFICATION_RATE_LIMIT: 60,
    EMAIL_VERIFICATION_TOKEN: 60 * 15,
    AUTH_USER: 60,
    LEADERBOARD_TOP: 30,
    LEADERBOARD_ME: 30,
    ACADEMIC_SUMMARY: 60,
    USER_FRIENDS: 30,
    
    // 🚀 TIER-5 RESULT-DTO CACHE ADDITIONS (seconds)
    USER_PROFILE: 60,
    ACADEMIC_REPORT: 60,
    BATTLE_ANALYTICS: 30,
};