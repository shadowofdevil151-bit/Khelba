/**
 * Client-side in-memory cache.
 *
 * Layers:
 *  1. Storage      — strict LRU + priority-based eviction
 *  2. Freshness    — TTL (fresh) + staleTtl (usable-but-stale grace window)
 *  3. Dedup        — one in-flight request per key
 *  4. SWR          — return stale instantly, revalidate in background
 *  5. Policy       — per-key TTL/priority defaults (single source of truth)
 *  6. Subscription — components can react to background updates (no stale UI)
 */

export const CACHE_PRIORITY = Object.freeze({
    HIGH: 'HIGH',
    MEDIUM: 'MEDIUM',
    LOW: 'LOW'
});

const CATEGORY_LIMITS = Object.freeze({ HIGH: 15, MEDIUM: 30, LOW: 105 });
const TOTAL_LIMIT = 150;
const EVICTION_ORDER = ['LOW', 'MEDIUM', 'HIGH'];

export const CACHE_TTL = Object.freeze({
    DEFAULT: 2 * 60 * 1000,
    ACADEMIC_SUMMARY: 3 * 60 * 1000,
    SUBJECT_REPORT: 3 * 60 * 1000,
    CQ_CHAPTER_SUMMARY: 2 * 60 * 1000,
    BATTLE_ANALYTICS: 90 * 1000,
    DASHBOARD: 60 * 1000,
    ANALYTICS_STALE: 24 * 60 * 60 * 1000,
    NOTES: 60 * 60 * 1000,
    CHAT_HISTORY: 5 * 60 * 1000,
    SOCIAL_LIST: 2 * 60 * 1000,
    PUBLIC_PROFILE: 2 * 60 * 1000,
    USER_SEARCH: 30 * 1000
});

/* ------------------------------------------------------------------ */
/* Normalization — identical data must always produce an identical key */
/* ------------------------------------------------------------------ */

function normalizeCode(value) {
    return String(value ?? '').trim().toUpperCase();
}

function normalizeId(value) {
    return String(value ?? '').trim();
}

/** Order-independent, deduplicated, uppercase subject-code list. */
export function normalizeSubjectCodes(subjectCodes) {
    const list = Array.isArray(subjectCodes)
        ? subjectCodes
        : String(subjectCodes ?? '').split(',');
    return [...new Set(list.map(normalizeCode).filter(Boolean))].sort().join(',');
}

/** Split "path?a=1&b=2" into a path and decoded params. */
function parseKey(key) {
    const raw = String(key ?? '');
    const index = raw.indexOf('?');
    if (index === -1) return { path: raw, params: new URLSearchParams() };
    return {
        path: raw.slice(0, index),
        params: new URLSearchParams(raw.slice(index + 1))
    };
}

/* ------------------------------------------------------------------ */
/* Key registry                                                        */
/* ------------------------------------------------------------------ */

const CHAT_PREFIX = 'chat:history:';
const NOTES_PREFIX = 'notes:chapter:';

const PATHS = Object.freeze({
    academicSummary: '/academic/report/summary',
    subjectReport: '/academic/report',
    cqChapterSummary: '/academic/cq/chapter-summary',
    battleAnalytics: '/battle/analytics',
    dashboard: '/leaderboard/dashboard',
    friends: '/users/friends',
    search: '/users/search'
});

/* ------------------------------------------------------------------ */
/* Policies — TTL + priority defaults resolved from the key itself     */
/* ------------------------------------------------------------------ */

const PATH_POLICIES = Object.freeze({
    [PATHS.academicSummary]: { ttl: CACHE_TTL.ACADEMIC_SUMMARY, priority: CACHE_PRIORITY.MEDIUM },
    [PATHS.subjectReport]: { ttl: CACHE_TTL.SUBJECT_REPORT, priority: CACHE_PRIORITY.MEDIUM },
    [PATHS.cqChapterSummary]: { ttl: CACHE_TTL.CQ_CHAPTER_SUMMARY, priority: CACHE_PRIORITY.LOW },
    [PATHS.battleAnalytics]: { ttl: CACHE_TTL.BATTLE_ANALYTICS, priority: CACHE_PRIORITY.HIGH },
    [PATHS.dashboard]: { ttl: CACHE_TTL.DASHBOARD, priority: CACHE_PRIORITY.HIGH },
    [PATHS.friends]: { ttl: CACHE_TTL.SOCIAL_LIST, priority: CACHE_PRIORITY.MEDIUM },
    [PATHS.search]: { ttl: CACHE_TTL.USER_SEARCH, priority: CACHE_PRIORITY.LOW }
});

const DEFAULT_POLICY = Object.freeze({
    ttl: CACHE_TTL.DEFAULT,
    priority: CACHE_PRIORITY.LOW
});

/**
 * Resolve the storage policy for a key.
 * Explicit options passed to fetch() always win over these defaults.
 */
export function getKeyPolicy(key) {
    const raw = String(key ?? '');
    if (raw.startsWith(CHAT_PREFIX)) {
        // Socket is the source of truth for live messages; cache is a warm start.
        return { ttl: CACHE_TTL.CHAT_HISTORY, priority: CACHE_PRIORITY.MEDIUM };
    }
    if (raw.startsWith(NOTES_PREFIX)) {
        return { ttl: CACHE_TTL.NOTES, priority: CACHE_PRIORITY.LOW };
    }
    const { path } = parseKey(raw);
    if (PATH_POLICIES[path]) return PATH_POLICIES[path];
    if (/^\/users\/[^/]+\/profile$/.test(path)) {
        return { ttl: CACHE_TTL.PUBLIC_PROFILE, priority: CACHE_PRIORITY.LOW };
    }
    if (/^\/users\/[^/]+$/.test(path)) {
        return { ttl: CACHE_TTL.DEFAULT, priority: CACHE_PRIORITY.HIGH };
    }
    return DEFAULT_POLICY;
}

/* ------------------------------------------------------------------ */
/* Cache                                                               */
/* ------------------------------------------------------------------ */

class Cache {
    constructor() {
        this.store = new Map(); // insertion order === LRU order
        this.pendingRequests = new Map();
        this.requestVersions = new Map();
        this.listeners = new Map();
        this.priorityCounts = { HIGH: 0, MEDIUM: 0, LOW: 0 };
    }

    generateKey(url, params = {}) {
        const searchParams = new URLSearchParams();
        Object.keys(params)
            .filter((key) => params[key] !== undefined && params[key] !== null)
            .sort()
            .forEach((key) => {
                const value = params[key];
                searchParams.set(key, Array.isArray(value) ? value.join(',') : String(value));
            });
        const query = searchParams.toString();
        return query ? `${url}?${query}` : url;
    }

    /* ---------------------------- reads ---------------------------- */

    /**
     * Returns cached data while it is still usable (fresh OR within the
     * stale grace window). Returns null once it is fully expired.
     */
    get(key) {
        const meta = this.getWithMeta(key);
        return meta ? meta.data : null;
    }

    /**
     * Synchronous read with freshness info.
     * Lets a page decide "render instantly from cache" vs "show loading"
     * without awaiting a promise (kills the loading flash).
     */
    getWithMeta(key) {
        const entry = this.store.get(key);
        if (!entry) return null;

        const now = Date.now();
        if (now > entry.staleExpiresAt) {
            this._removeEntry(key);
            return null;
        }

        this._touch(key, entry);
        return {
            data: entry.data,
            timestamp: entry.timestamp,
            expiresAt: entry.expiresAt,
            staleExpiresAt: entry.staleExpiresAt,
            isFresh: now <= entry.expiresAt,
            isStale: now > entry.expiresAt,
            priority: entry.priority
        };
    }

    has(key) {
        return this.getWithMeta(key) !== null;
    }

    /* --------------------------- writes ---------------------------- */

    set(key, data, ttl, priority, staleTtl = null) {
        if (data === undefined) return data;

        const policy = getKeyPolicy(key);
        const resolvedTtl = Number.isFinite(ttl) ? ttl : policy.ttl;
        const resolvedPriority = priority || policy.priority;
        const grace = Number.isFinite(staleTtl) ? staleTtl : resolvedTtl * 2;

        if (this.store.has(key)) this._removeEntry(key);
        this._evictIfNeeded(resolvedPriority);

        const now = Date.now();
        this.store.set(key, {
            data,
            timestamp: now,
            expiresAt: now + resolvedTtl,
            staleExpiresAt: now + Math.max(grace, resolvedTtl),
            ttl: resolvedTtl,
            priority: resolvedPriority
        });
        this.priorityCounts[resolvedPriority] += 1;

        this._notify(key, data);
        return data;
    }

    _touch(key, entry) {
        this.store.delete(key);
        this.store.set(key, entry);
    }

    _removeEntry(key) {
        const entry = this.store.get(key);
        if (!entry) return;
        this.store.delete(key);
        this.priorityCounts[entry.priority] -= 1;
    }

    _evictIfNeeded(newEntryPriority) {
        if (this.priorityCounts[newEntryPriority] >= CATEGORY_LIMITS[newEntryPriority]) {
            this._evictOldestByPriority(newEntryPriority);
            return;
        }
        if (this.store.size >= TOTAL_LIMIT) {
            for (const priority of EVICTION_ORDER) {
                if (this.priorityCounts[priority] > 0) {
                    this._evictOldestByPriority(priority);
                    return;
                }
            }
        }
    }

    _evictOldestByPriority(priority) {
        for (const [key, entry] of this.store.entries()) {
            if (entry.priority === priority) {
                this._removeEntry(key);
                return;
            }
        }
    }

    /* ------------------------ subscriptions ------------------------ */

    /**
     * Subscribe to fresh data for a key (including background revalidation).
     * Returns an unsubscribe function. This is what makes SWR safe:
     * the UI renders cached data instantly, then updates when fresh data lands.
     */
    subscribe(key, listener) {
        if (typeof listener !== 'function') return () => { };
        if (!this.listeners.has(key)) this.listeners.set(key, new Set());
        const bucket = this.listeners.get(key);
        bucket.add(listener);
        return () => {
            bucket.delete(listener);
            if (bucket.size === 0) this.listeners.delete(key);
        };
    }

    _notify(key, data) {
        const bucket = this.listeners.get(key);
        if (!bucket || bucket.size === 0) return;
        for (const listener of [...bucket]) {
            try {
                listener(data);
            } catch {
                // A broken subscriber must never break the cache.
            }
        }
    }

    /* ------------------------- invalidation ------------------------ */

    invalidate(key) {
        this._removeEntry(key);
        this._bumpVersion(key);
    }

    /** Predicate-based invalidation: exact, no regex guessing. */
    invalidateWhere(predicate) {
        for (const key of [...this.store.keys()]) {
            if (predicate(parseKey(key), key)) this._removeEntry(key);
        }
        for (const key of [...this.pendingRequests.keys()]) {
            if (predicate(parseKey(key), key)) this._bumpVersion(key);
        }
    }

    invalidatePath(path) {
        this.invalidateWhere(({ path: keyPath }) => keyPath === path);
    }

    invalidatePrefix(prefix) {
        const needle = String(prefix);
        this.invalidateWhere((_parsed, key) => key.startsWith(needle));
    }

    /** Kept for backward compatibility with existing call sites. */
    invalidatePattern(pattern) {
        const matches = (key) =>
            pattern instanceof RegExp ? pattern.test(key) : key.includes(String(pattern));
        this.invalidateWhere((_parsed, key) => matches(key));
    }

    _bumpVersion(key) {
        this.pendingRequests.delete(key);
        this.requestVersions.set(key, (this.requestVersions.get(key) || 0) + 1);
    }

    clear() {
        this.store.clear();
        this.pendingRequests.clear();
        this.priorityCounts = { HIGH: 0, MEDIUM: 0, LOW: 0 };
        for (const key of this.requestVersions.keys()) {
            this.requestVersions.set(key, (this.requestVersions.get(key) || 0) + 1);
        }
    }

    /* ---------------------------- fetch ---------------------------- */

    async fetch(key, fetcher, options = {}) {
        const policy = getKeyPolicy(key);
        const {
            ttl = policy.ttl,
            priority = policy.priority,
            staleTtl = null,
            forceRefresh = false,
            staleWhileRevalidate = false,
            onRevalidate = null
        } = options;

        if (forceRefresh) {
            this.invalidate(key);
        } else {
            const meta = this.getWithMeta(key);
            if (meta) {
                if (meta.isFresh) return meta.data;
                if (staleWhileRevalidate) {
                    this._revalidate(key, fetcher, { ttl, staleTtl, priority, onRevalidate });
                    return meta.data;
                }
            }
            const pending = this.pendingRequests.get(key);
            if (pending) return pending;
        }

        return this._request(key, fetcher, { ttl, staleTtl, priority });
    }

    _request(key, fetcher, { ttl, staleTtl, priority }) {
        const version = (this.requestVersions.get(key) || 0) + 1;
        this.requestVersions.set(key, version);

        const requestPromise = Promise.resolve()
            .then(fetcher)
            .then((data) => {
                // Never let a superseded request repopulate the cache.
                if (this.requestVersions.get(key) === version) {
                    this.set(key, data, ttl, priority, staleTtl);
                }
                return data;
            })
            .finally(() => {
                if (this.pendingRequests.get(key) === requestPromise) {
                    this.pendingRequests.delete(key);
                }
            });

        this.pendingRequests.set(key, requestPromise);
        return requestPromise;
    }

    /** Silent background refresh. UI already has usable data. */
    _revalidate(key, fetcher, { ttl, staleTtl, priority, onRevalidate }) {
        const pending = this.pendingRequests.get(key);
        if (pending) {
            if (typeof onRevalidate === 'function') {
                pending.then(() => {
                    const meta = this.getWithMeta(key);
                    if (meta) onRevalidate(meta.data);
                }).catch(() => {
                    // Keep serving stale data on failure.
                });
            }
            return;
        }

        const version = (this.requestVersions.get(key) || 0) + 1;
        this.requestVersions.set(key, version);

        const requestPromise = Promise.resolve()
            .then(fetcher)
            .then((data) => {
                if (this.requestVersions.get(key) !== version) return;
                this.set(key, data, ttl, priority, staleTtl); // notifies subscribers
                if (typeof onRevalidate === 'function') onRevalidate(data);
            })
            .catch(() => {
                // Keep serving stale data on failure.
            })
            .finally(() => {
                if (this.pendingRequests.get(key) === requestPromise) {
                    this.pendingRequests.delete(key);
                }
            });

        this.pendingRequests.set(key, requestPromise);
    }

    getStats() {
        return {
            size: this.store.size,
            pendingRequests: this.pendingRequests.size,
            subscribers: this.listeners.size,
            totalLimit: TOTAL_LIMIT,
            byPriority: { ...this.priorityCounts },
            categoryLimits: CATEGORY_LIMITS
        };
    }
}

export const cache = new Cache();

/* ------------------------------------------------------------------ */
/* Keys — normalized so identical data never gets two entries          */
/* ------------------------------------------------------------------ */

export const cacheKeys = {
    academicReport: (subjectCodes) =>
        cache.generateKey(PATHS.academicSummary, {
            subject_codes: normalizeSubjectCodes(subjectCodes)
        }),
    subjectReport: (subjectCode) =>
        cache.generateKey(PATHS.subjectReport, { subject_code: normalizeCode(subjectCode) }),
    cqChapterSummary: (subjectCode, chapter) =>
        cache.generateKey(PATHS.cqChapterSummary, {
            subject_code: normalizeCode(subjectCode),
            chapter
        }),
    battleAnalytics: () => PATHS.battleAnalytics,
    dashboardSnapshot: () => PATHS.dashboard,
    leaderboard: () => PATHS.dashboard,
    userProfile: (userId = 'me') => `/users/${normalizeId(userId) || 'me'}`,
    publicProfile: (userId) => `/users/${normalizeId(userId)}/profile`,
    friendsList: () => PATHS.friends,
    userSearch: (username) =>
        cache.generateKey(PATHS.search, { username: String(username ?? '').trim().toLowerCase() }),
    chatHistory: (userId) => `${CHAT_PREFIX}${normalizeId(userId)}`,
    noteChapter: (file) => `${NOTES_PREFIX}${String(file ?? '')}`
};

/* ------------------------------------------------------------------ */
/* Invalidation helpers — precise, param-aware, no fragile regex       */
/* ------------------------------------------------------------------ */

export function invalidateAcademicCache(subjectCode = null) {
    // Aggregate summary + dashboard streak always change after study activity.
    cache.invalidatePath(PATHS.academicSummary);
    cache.invalidatePath(PATHS.dashboard);

    if (!subjectCode) {
        cache.invalidatePath(PATHS.subjectReport);
        cache.invalidatePath(PATHS.cqChapterSummary);
        return;
    }

    const target = normalizeCode(subjectCode);
    cache.invalidate(cacheKeys.subjectReport(target));
    // Exact param match — works regardless of param order or encoding.
    cache.invalidateWhere(
        ({ path, params }) =>
            path === PATHS.cqChapterSummary &&
            normalizeCode(params.get('subject_code')) === target
    );
}

export function invalidateBattleCache() {
    cache.invalidatePath(PATHS.battleAnalytics);
    cache.invalidatePath(PATHS.dashboard);
    cache.invalidate(cacheKeys.userProfile('me'));
}

export function invalidateUserCache(userId = 'me') {
    const id = normalizeId(userId) || 'me';
    cache.invalidate(cacheKeys.userProfile(id));
    if (id !== 'me') cache.invalidate(cacheKeys.publicProfile(id));
    cache.invalidatePath(PATHS.friends);
}

/** Friend/request lists + search results. Does NOT touch chat threads. */
export function invalidateSocialCache() {
    cache.invalidatePath(PATHS.friends);
    cache.invalidatePath(PATHS.search);
}

/**
 * Friendship changed (accepted / removed / declined).
 * Must drop the conversation too, otherwise a non-friend could keep
 * reading a cached thread during the stale grace window.
 */
export function invalidateFriendshipCache(userId) {
    invalidateSocialCache();
    cache.invalidate(cacheKeys.userProfile('me'));
    if (userId) {
        cache.invalidate(cacheKeys.publicProfile(userId));
        invalidateChatCache(userId);
    }
}

export function invalidatePublicProfileCache(userId) {
    if (userId) cache.invalidate(cacheKeys.publicProfile(userId));
    cache.invalidate(cacheKeys.userProfile('me'));
    cache.invalidatePath(PATHS.friends);
}

export function invalidateChatCache(userId) {
    if (userId) cache.invalidate(cacheKeys.chatHistory(userId));
    else cache.invalidatePrefix(CHAT_PREFIX);
}

export function invalidateNotesCache(file) {
    if (file) cache.invalidate(cacheKeys.noteChapter(file));
    else cache.invalidatePrefix(NOTES_PREFIX);
}