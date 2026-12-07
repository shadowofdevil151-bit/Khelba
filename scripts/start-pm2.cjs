const { spawn } = require("node:child_process");
const Redis = require("ioredis");
require("dotenv").config();

const root = require("node:path").resolve(__dirname, "..");
const redisUrl = process.env.REDIS_URL;

function runPm2(args) {
    return new Promise((resolve, reject) => {
        const command = process.platform === "win32" ? process.env.ComSpec || "cmd.exe" : "pm2";
        const commandArgs = process.platform === "win32"
            ? ["/d", "/s", "/c", "pm2", ...args]
            : args;
        const child = spawn(command, commandArgs, {
            cwd: root,
            stdio: "inherit",
            windowsHide: true
        });
        child.once("error", reject);
        child.once("exit", (code) => code === 0
            ? resolve()
            : reject(new Error(`pm2 ${args.join(" ")} exited with code ${code}`)));
    });
}

async function waitForRedis(timeoutMs = 120000) {
    if (!redisUrl) throw new Error("REDIS_URL is missing from the environment or root .env.");
    const deadline = Date.now() + timeoutMs;
    let lastError;

    while (Date.now() < deadline) {
        const client = new Redis(redisUrl, {
            lazyConnect: true,
            connectTimeout: 1500,
            maxRetriesPerRequest: 1,
            retryStrategy: () => null
        });
        try {
            await client.connect();
            if (await client.ping() === "PONG") return;
        } catch (error) {
            lastError = error;
        } finally {
            client.disconnect();
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    throw new Error(
        `Redis at ${new URL(redisUrl).hostname}:${new URL(redisUrl).port || 6379} did not become ready in ${timeoutMs / 1000}s. Start Docker Desktop and retry.`,
        { cause: lastError }
    );
}

async function start() {
    await runPm2(["start", "ecosystem.config.cjs", "--only", "khelba-redis"]);
    console.log("Waiting for local Redis before starting the backend...");
    await waitForRedis();
    await runPm2(["start", "ecosystem.config.cjs", "--only", "khelba-api"]);
    await runPm2(["start", "ecosystem.config.cjs", "--only", "khelba-worker"]);
    await runPm2(["save"]);
}

start().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
