import crypto from "crypto";
import { redis } from "../config/redis.js";
import { serverConfig } from "../config/env.js";
import { securityConfig } from "../config/env.js";

const CODE_TTL_SECONDS = 60;
const STATE_TTL_MS = 10 * 60 * 1000;

const stateSecret = securityConfig.tokens.accessTokenSecret;

export const isMobilePlatform = (req) =>
    String(req?.get?.("X-Client-Platform") || "").trim().toLowerCase() === "mobile";

export const isAllowedMobileRedirect = (redirect) => {
    if (typeof redirect !== "string" || !redirect) return false;
    if (serverConfig.mobileAppRedirects.includes(redirect)) return true;
    if (serverConfig.env === "production") return false;
    try {
        const url = new URL(redirect);
        return url.protocol === "exp:" || url.protocol === "khelba:";
    } catch {
        return false;
    }
};

export const signMobileState = ({ redirect, state }) => {
    const payload = {
        mobile: true,
        redirect,
        state,
        exp: Date.now() + STATE_TTL_MS
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = crypto.createHmac("sha256", stateSecret).update(encoded).digest("base64url");
    return `${encoded}.${signature}`;
};

export const verifyMobileState = (signedState) => {
    if (typeof signedState !== "string") return null;
    const parts = signedState.split(".");
    if (parts.length !== 2) return null;
    const [encoded, signature] = parts;
    const expected = crypto.createHmac("sha256", stateSecret).update(encoded).digest("base64url");
    const signatureBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (signatureBuffer.length !== expectedBuffer.length
        || !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) return null;
    try {
        const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
        if (!payload.mobile || payload.exp < Date.now()) return null;
        if (!isAllowedMobileRedirect(payload.redirect)) return null;
        if (!/^[A-Za-z0-9_-]{16,128}$/.test(String(payload.state || ""))) return null;
        return payload;
    } catch {
        return null;
    }
};

export const buildAppRedirect = (redirect, params) => {
    const url = new URL(redirect);
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    });
    return url.toString();
};

export const issueMobileGoogleCode = async ({ userId, redirect }) => {
    const code = crypto.randomBytes(32).toString("hex");
    await redis.set(
        `auth:mobile-google-code:${crypto.createHash("sha256").update(code).digest("hex")}`,
        JSON.stringify({ userId: String(userId), redirect }),
        "EX",
        CODE_TTL_SECONDS,
        "NX"
    );
    return code;
};

export const consumeMobileGoogleCode = async ({ code, redirect }) => {
    if (!/^[a-f0-9]{64}$/i.test(String(code || ""))) return null;
    if (typeof redirect !== "string" || !isAllowedMobileRedirect(redirect)) return null;
    const key = `auth:mobile-google-code:${crypto.createHash("sha256").update(String(code)).digest("hex")}`;
    const raw = await redis.getdel(key);
    if (!raw) return null;
    try {
        const record = JSON.parse(raw);
        return record.redirect === redirect ? record.userId : null;
    } catch {
        return null;
    }
};
