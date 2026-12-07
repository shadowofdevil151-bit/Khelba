module.exports = {
    apps: [
        {
            name: "khelba-redis",
            script: "./scripts/pm2-redis.cjs",
            interpreter: "node",
            cwd: __dirname,
            instances: 1,
            exec_mode: "fork",
            autorestart: true,
            watch: false,
            restart_delay: 5000,
            max_restarts: 20,
            env: {
                PROCESS_TYPE: "redis_supervisor"
            }
        },
        {
            name: "khelba-api",
            script: "./server.js",
            node_args: "--import ./src/telemetry-preload.js",
            cwd: __dirname,
            instances: 1,
            exec_mode: "fork",
            autorestart: true,
            watch: false,
            restart_delay: 3000,
            max_memory_restart: "1G",
            env: {
                PROCESS_TYPE: "api_server",
                OTEL_SERVICE_NAME: "khelba-api",
                RUN_WORKER_IN_PROCESS: "false",
                // OTEL_SDK_DISABLED: "true" // Uncomment to disable OpenTelemetry and save ~80MB RAM
            }
        },
        {
            name: "khelba-worker",
            script: "./src/workers/start.js",
            node_args: "--import ./src/telemetry-preload.js",
            cwd: __dirname,
            instances: 1,
            exec_mode: "fork",
            autorestart: true,
            watch: false,
            restart_delay: 3000,
            max_memory_restart: "1G",
            env: {
                PROCESS_TYPE: "job_worker",
                OTEL_SERVICE_NAME: "khelba-worker",
                // OTEL_SDK_DISABLED: "true" // Uncomment to disable OpenTelemetry
            }
        }
    ]
};