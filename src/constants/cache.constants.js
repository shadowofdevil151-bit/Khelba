// src/constants/cache.constants.js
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
    // 🚀 OPTIMIZATION: Short-lived cache for authenticated user payloads
    AUTH_USER: (userId) => `auth:user:${userId}`,
};

export const CACHE_TTL = {
    BLACKLIST_TOKEN: securityConfig.tokens.accessTokenExpiry,
    PASSWORD_RESET_TOKEN: 60 * 15,
    PASSWORD_RESET_RATE_LIMIT: 60,
    EMAIL_VERIFICATION_RATE_LIMIT: 60,
    EMAIL_VERIFICATION_TOKEN: 60 * 15,
    // 🚀 OPTIMIZATION: 60 seconds is the sweet spot for performance vs data freshness
    AUTH_USER: 60,
};