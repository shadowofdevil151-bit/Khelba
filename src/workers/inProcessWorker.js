import { Worker } from "bullmq";
import { serverConfig } from "../config/env.js";
import { AppLogger } from "../utils/logger.js";
import { QUEUE_NAME, redisConnectionOptions } from "../config/queue.js";
import { JobRegistry } from "./jobRegistry.js";
import { decryptQueuePayload } from "../utils/queuePayload.js";
import {
    closeBattleEmitter,
    initializeBattleEmitter
} from "./handlers/battle/socketEmitter.js";

let worker = null;
let started = false;

// Runs the BullMQ worker INSIDE the API process.
// It deliberately does NOT connect MongoDB (the API already did)
// and does NOT register SIGTERM handlers (server.js owns shutdown).
export const startInProcessWorker = async () => {
    if (started) return;
    started = true;

    await initializeBattleEmitter();

    worker = new Worker(
        QUEUE_NAME,
        async (job) => {
            const { name, data } = job;
            if (!name) {
                throw new Error(`Job ID ${job.id} rejected: Missing required job name.`);
            }
            try {
                const processJob = JobRegistry.getProcessor(name);
                const payload = data?.encryptedPayload
                    ? await decryptQueuePayload(data.encryptedPayload)
                    : data;
                await processJob(payload, job);
            } catch (error) {
                AppLogger.error("Task execution pipeline failure", error, {
                    jobId: job.id,
                    jobName: name
                });
                throw error;
            }
        },
        {
            connection: redisConnectionOptions,
            concurrency: serverConfig.worker.concurrency || 1,
            lockDuration: serverConfig.worker.lockDurationMS || 30000,
            limiter: serverConfig.worker.limitMax ? {
                max: serverConfig.worker.limitMax,
                duration: serverConfig.worker.limitDurationMS || 1000
            } : undefined
        }
    );

    worker.on("active", (job) => {
        AppLogger.info("Job processing started", { jobId: job.id, jobName: job.name });
    });
    worker.on("completed", (job) => {
        AppLogger.info("Job execution completed successfully", { jobId: job.id, jobName: job.name });
    });
    worker.on("failed", (job, err) => {
        AppLogger.error("Job execution pipeline hard fault", err, {
            jobId: job?.id,
            jobName: job?.name,
            attemptsMade: job?.attemptsMade
        });
    });
    worker.on("stalled", (jobId, prev) => {
        AppLogger.warn("Job has stalled and will be re-processed", { jobId, previousState: prev });
    });
    worker.on("error", (err) => {
        AppLogger.error("BullMQ internal connection or operational failure", err);
    });

    await worker.waitUntilReady();
    AppLogger.info("In-process job worker context fully online", {
        service: serverConfig.serviceName,
        queueName: QUEUE_NAME
    });
};

export const closeInProcessWorker = async () => {
    if (worker) {
        await worker.close();
        worker = null;
        AppLogger.info("In-process BullMQ worker closed cleanly.");
    }
    await closeBattleEmitter();
    started = false;
};