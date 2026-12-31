import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "./asyncHandler.middleware.js";
import { authenticateAccessToken } from "../modules/auth/authenticateAccessToken.js";

const extractAccessToken = (req) => {
    const authHeader = req.headers.authorization;
    let accessToken = null;

    if (authHeader) {
        const bearerMatch = /^Bearer\s+(\S+)$/i.exec(authHeader);
        accessToken = bearerMatch ? bearerMatch[1] : authHeader.trim();
    } else if (typeof req.cookies?.accessToken === "string") {
        accessToken = req.cookies.accessToken;
    }

    return accessToken;
};

export const authenticateUser = asyncHandler(async (req, res, next) => {
    const authenticated = await authenticateAccessToken(extractAccessToken(req));
    req.token = authenticated.token;
    req.user = authenticated.user;
    return next();
});

// Optional auth: attaches req.user when a valid token is present, but never
// rejects guests — req.user stays undefined so public routes can serve both.
export const optionalAuthenticateUser = asyncHandler(async (req, res, next) => {
    try {
        const accessToken = extractAccessToken(req);
        if (!accessToken) return next();
        const authenticated = await authenticateAccessToken(accessToken);
        req.token = authenticated.token;
        req.user = authenticated.user;
    } catch {
        // Guest / invalid token: continue without user.
    }
    return next();
});
