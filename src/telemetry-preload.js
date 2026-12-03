import "dotenv/config";

// CRITICAL 1GB RAM OPTIMIZATION:
// If OTEL is disabled, don't even load the instrumentation hook.
// This prevents Node.js from loading the @opentelemetry/instrumentation package entirely.
if (process.env.OTEL_SDK_DISABLED !== 'true') {
    const { register } = await import("node:module");
    const path = await import("node:path");
    const { pathToFileURL } = await import("node:url");

    const cwd = process.cwd();
    const parentUrl = pathToFileURL(cwd.endsWith(path.sep) ? cwd : `${cwd}${path.sep}`);

    register("@opentelemetry/instrumentation/hook.mjs", parentUrl);
    await import("./observability.js");
}