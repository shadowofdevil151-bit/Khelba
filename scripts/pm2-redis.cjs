const { spawn } = require("node:child_process");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
let stopping = false;
let composeProcess;

function runCompose(args) {
    return new Promise((resolve) => {
        composeProcess = spawn("docker", ["compose", ...args], {
            cwd: root,
            stdio: "inherit",
            windowsHide: true
        });
        composeProcess.once("error", (error) => resolve({ code: 1, error }));
        composeProcess.once("exit", (code) => resolve({ code: code ?? 1 }));
    }).finally(() => {
        composeProcess = undefined;
    });
}

async function superviseRedis() {
    while (!stopping) {
        const result = await runCompose(["up", "-d", "redis"]);
        if (stopping) return;
        if (result.code !== 0) {
            console.error("Could not start local Redis with Docker Compose; retrying shortly.", result.error || "");
            await new Promise((resolve) => setTimeout(resolve, 5000));
            continue;
        }

        const health = await runCompose(["exec", "-T", "redis", "redis-cli", "ping"]);
        if (health.code === 0) {
            console.log("Local Redis is ready and supervised by PM2.");
            await new Promise((resolve) => setTimeout(resolve, 5000));
            continue;
        }

        console.error("Local Redis did not answer PING; retrying Docker Compose.");
        await new Promise((resolve) => setTimeout(resolve, 5000));
    }
}

async function shutdown(signal) {
    if (stopping) return;
    stopping = true;
    console.log(`Stopping PM2-managed local Redis after ${signal}.`);
    if (composeProcess) composeProcess.kill();
    const result = await runCompose(["stop", "redis"]);
    process.exitCode = result.code === 0 ? 0 : 1;
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));

superviseRedis().catch((error) => {
    console.error("Redis supervisor failed.", error);
    process.exitCode = 1;
});
