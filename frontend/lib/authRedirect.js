export function sanitizeRedirect(value) {
    if (typeof value !== "string") return null;

    const candidate = value.trim();
    if (!candidate.startsWith("/") || candidate.startsWith("//")) return null;

    try {
        const url = new URL(candidate, window.location.origin);
        if (url.origin !== window.location.origin) return null;
        return `${url.pathname}${url.search}${url.hash}`;
    } catch {
        return null;
    }
}

export function preserveAuthRedirect() {
    try {
        const next = new URLSearchParams(window.location.search).get("next");
        const safeNext = sanitizeRedirect(next);
        if (safeNext) sessionStorage.setItem("auth:next", safeNext);
    } catch {
        // OAuth can continue without redirect persistence.
    }
}
