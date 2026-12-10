// src/modules/auth/authenticateAccessToken.js
import mongoose from "mongoose";
import { jwtDecrypt } from "jose";
import { ApiError } from "../../utils/ApiError.js";
import { CacheService } from "../../services/cache.service.js";
import { CACHE_KEYS, CACHE_TTL } from "../../constants/cache.constants.js";
import { securityConfig } from "../../config/env.js";
import { User } from "../../models/user.model.js";
import { Session } from "../../models/session.model.js";

export const authenticateAccessToken = async (accessToken) => {
    if (typeof accessToken !== "string" || accessToken.length === 0) {
        throw new ApiError(401, "Authentication token is missing.").asWarn();
    }
    if (await CacheService.get(CACHE_KEYS.BLACKLIST_TOKEN(accessToken))) {
        throw new ApiError(401, "Session expired. Please log in again.").asWarn();
    }
    let payload;
    try {
        ({ payload } = await jwtDecrypt(accessToken, securityConfig.tokens.accessTokenSecret));
    } catch (error) {
        const message = error.code === "ERR_JWT_EXPIRED" || error.message?.includes("expired")
            ? "Access token has expired."
            : "Access token is invalid.";
        throw new ApiError(401, message).asWarn();
    }
    const { userId, sessionId, tokenVersion } = payload;
    if (
        typeof userId !== "string" ||
        !mongoose.isValidObjectId(userId) ||
        typeof sessionId !== "string" ||
        !mongoose.isValidObjectId(sessionId) ||
        !Number.isSafeInteger(tokenVersion)
    ) {
        throw new ApiError(401, "Access token is invalid.").asWarn();
    }

    // 🚀 OPTIMIZATION: Check Redis cache first to avoid DB IOPS on every request
    let user = null;
    const cacheKey = CACHE_KEYS.AUTH_USER(userId);

    try {
        const cachedRaw = await CacheService.get(cacheKey);
        if (cachedRaw) {
            const cached = JSON.parse(cachedRaw);
            // Validate cache against JWT claims to ensure it hasn't been revoked
            if (cached.status === "ACTIVE" && cached.tokenVersion === tokenVersion) {
                user = cached;
            } else {
                await CacheService.del(cacheKey);
            }
        }
    } catch (error) {
        // Redis failure shouldn't break auth, fall through to DB
    }

    if (!user) {
        const [dbUser, session] = await Promise.all([
            User.findById(userId).select("_id username avatar avatarDisplay badgeAuraEnabled role tier tokenVersion status academicLevel completedChaptersCount profile.education_level profile.education_year profile.education_stream"),
            Session.findOne({
                _id: sessionId,
                user: userId,
                isValid: true,
                expiresAt: { $gt: new Date() }
            }).select("_id")
        ]);

        if (!dbUser || dbUser.status !== "ACTIVE" || dbUser.tokenVersion !== tokenVersion || !session) {
            throw new ApiError(401, "Session has expired or been revoked.").asWarn();
        }

        user = dbUser;

        // 🚀 OPTIMIZATION: Store in Redis for 60 seconds
        try {
            const cachePayload = {
                _id: user._id.toString(),
                username: user.username,
                avatar: user.avatar,
                avatarDisplay: user.avatarDisplay,
                badgeAuraEnabled: user.badgeAuraEnabled,
                role: user.role,
                tier: user.tier,
                tokenVersion: user.tokenVersion,
                status: user.status,
                academicLevel: user.academicLevel || "ROOKIE",
                completedChaptersCount: user.completedChaptersCount || 0,
                profile: user.profile
            };
            await CacheService.set(cacheKey, JSON.stringify(cachePayload), CACHE_TTL.AUTH_USER);
        } catch (error) {
            // Ignore cache write failures
        }
    }

    return {
        token: accessToken,
        user: {
            _id: user._id.toString(),
            username: user.username,
            avatar_url: user.avatar?.url || null,
            avatarDisplay: user.avatarDisplay || "profile",
            badgeAuraEnabled: user.badgeAuraEnabled !== false,
            role: user.role,
            tier: user.tier,
            tokenVersion: user.tokenVersion,
            academicLevel: user.academicLevel || "ROOKIE",
            completedChaptersCount: user.completedChaptersCount || 0,
            profile: {
                education_level: user.profile?.education_level || "HSC",
                education_year: user.profile?.education_year || 1,
                education_stream: user.profile?.education_stream || "SCIENCE"
            }
        }
    };
};