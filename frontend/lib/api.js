import { cache, CACHE_TTL } from "@/lib/cache";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN || "http://localhost:3000";
const API_BASE = `${API_ORIGIN}/api/v1`;
const REQUEST_TIMEOUT_MS = 20000;

let accessToken = null;

export const tokenStore = {
  get: () => accessToken,
  set: (token) => {
    accessToken = token;
  },
  clear: () => {
    accessToken = null;
  }
};

const parse = async (response) => {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(
      body?.data?.message ||
      body?.message ||
      "Request could not be completed."
    );
    error.status = response.status;
    error.body = body;
    throw error;
  }
  return body;
};

const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const transientStatuses = new Set([502, 503, 504]);
const refreshRetryableStatus = (status) =>
  status === 409 || status === 429 || status >= 500;

async function fetchWithTimeout(url, options) {
  const controller = new AbortController();
  const externalSignal = options.signal;
  let timedOut = false;

  const abortFromCaller = () => controller.abort();
  if (externalSignal?.aborted) controller.abort();
  else externalSignal?.addEventListener("abort", abortFromCaller, { once: true });

  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal
    });
  } catch (error) {
    if (timedOut) {
      const timeoutError = new Error("Request timed out. Please try again.");
      timeoutError.name = "TimeoutError";
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", abortFromCaller);
  }
}

async function fetchWithRetry(url, options) {
  const method = (options.method || "GET").toUpperCase();
  const maxAttempts = method === "GET" ? 3 : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let response;
    try {
      response = await fetchWithTimeout(url, options);
    } catch (error) {
      if (
        options.signal?.aborted ||
        error.name === "AbortError" ||
        error.name === "TimeoutError" ||
        attempt === maxAttempts - 1
      ) {
        throw error;
      }
      await wait(250 * (attempt + 1) + Math.random() * 150);
      continue;
    }

    if (!transientStatuses.has(response.status) || attempt === maxAttempts - 1) {
      return response;
    }
    await wait(250 * (attempt + 1) + Math.random() * 150);
  }
  throw new Error("Request could not be completed.");
}

let refreshing = null;
const refresh = async () => {
  if (!refreshing) {
    refreshing = (async () => {
      const maxAttempts = 3;
      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        try {
          const response = await fetchWithTimeout(`${API_BASE}/auth/refresh`, {
            method: "POST",
            credentials: "include"
          });
          if (refreshRetryableStatus(response.status) && attempt < maxAttempts - 1) {
            await wait(300 * (attempt + 1));
            continue;
          }
          const body = await parse(response);
          tokenStore.set(body.data?.accessToken);
          return body.data;
        } catch (error) {
          if (error.status || attempt === maxAttempts - 1) throw error;
          await wait(300 * (attempt + 1));
        }
      }
      throw new Error("Session could not be restored.");
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
};

async function requestApi(path, options = {}, retry = true) {
  const headers = new Headers(options.headers || {});

  // ✅ FIX: Only set Content-Type if a body actually exists
  const hasBody = options.body !== undefined && options.body !== null;
  if (hasBody && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (tokenStore.get()) {
    headers.set("Authorization", `Bearer ${tokenStore.get()}`);
  }

  const response = await fetchWithRetry(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include"
  });

  if (response.status === 401 && retry && !path.startsWith("/auth/")) {
    // ✅ OPTIMIZATION: Skip /refresh if we already know this tab has no session
    const knownGuest = typeof window !== 'undefined' && sessionStorage.getItem('auth:known-guest') === '1';
    if (knownGuest) {
      tokenStore.clear();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth:session-invalid"));
      }
      const error = new Error("Session could not be restored.");
      error.status = 401;
      throw error;
    }

    try {
      await refresh();
      return requestApi(path, options, false);
    } catch (refreshError) {
      if (refreshError.status === 401) {
        tokenStore.clear();
        // ✅ Mark as known guest to prevent future refresh chains in this tab
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('auth:known-guest', '1');
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("auth:session-invalid"));
        }
      }
      throw refreshError;
    }
  }

  return parse(response);
}

/**
 * API client.
 *
 * Backward compatible:
 *   api(path)
 *   api(path, options)
 *   api(path, options, false) // old retry=false form
 *
 * Cached GET:
 *   api(path, {}, { cache: true, ttl: 60000 })
 *   api(path, {}, { cache: true, forceRefresh: true })
 */
export async function api(
  path,
  options = {},
  cacheOptionsOrRetry = {},
  retry = true
) {
  const legacyRetryMode = typeof cacheOptionsOrRetry === "boolean";
  const cacheOptions = legacyRetryMode ? {} : cacheOptionsOrRetry || {};
  const allowRetry = legacyRetryMode ? cacheOptionsOrRetry : retry;

  const method = (options.method || "GET").toUpperCase();
  const useCache = cacheOptions.cache === true && method === "GET";

  if (!useCache) {
    return requestApi(path, options, allowRetry);
  }

  const {
    ttl = CACHE_TTL.DEFAULT,
    forceRefresh = false
  } = cacheOptions;

  return cache.fetch(
    path,
    () => requestApi(path, options, allowRetry),
    { ttl, forceRefresh }
  );
}

export const authApi = {
  login: (data) =>
    api("/auth/login", {
      method: "POST",
      body: JSON.stringify(data)
    }),
  refresh
};

export { API_ORIGIN, API_BASE };