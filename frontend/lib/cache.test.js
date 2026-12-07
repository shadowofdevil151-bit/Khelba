import assert from "node:assert/strict";
import test from "node:test";
import { cache } from "./cache.js";

test("notifies later SWR callers when a shared refresh completes", async () => {
    const key = "test:swr-callbacks";
    cache.invalidate(key);
    cache.set(key, { value: "stale" }, -1, "LOW", 60_000);

    let resolveRefresh;
    const fetcher = () => new Promise((resolve) => {
        resolveRefresh = resolve;
    });
    const firstUpdates = [];
    const secondUpdates = [];
    const options = { ttl: 60_000, staleTtl: 60_000, staleWhileRevalidate: true };

    const firstResult = await cache.fetch(key, fetcher, {
        ...options,
        onRevalidate: (value) => firstUpdates.push(value)
    });
    const secondResult = await cache.fetch(key, fetcher, {
        ...options,
        onRevalidate: (value) => secondUpdates.push(value)
    });

    assert.deepEqual(firstResult, { value: "stale" });
    assert.deepEqual(secondResult, { value: "stale" });

    const freshValue = { value: "fresh" };
    resolveRefresh(freshValue);
    await new Promise((resolve) => setTimeout(resolve, 0));

    assert.deepEqual(firstUpdates, [freshValue]);
    assert.deepEqual(secondUpdates, [freshValue]);
    cache.invalidate(key);
});
