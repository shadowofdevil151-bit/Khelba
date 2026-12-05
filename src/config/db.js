import mongoose from "mongoose";
import { AppLogger } from "../utils/logger.js";
import { dbConfig } from "./env.js";

const mainConnectionOptions = {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 30000,
    maxIdleTimeMS: 30000,
    minPoolSize: 2,
    maxPoolSize: 20,
};

const secondaryConnectionOptions = {
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 30000,
    maxIdleTimeMS: 30000,
    minPoolSize: 1,
    maxPoolSize: 10,
};

const RETRY_INITIAL_DELAY_MS = 1000;
const RETRY_MAX_DELAY_MS = 30000;
let shuttingDown = false;

// 🚀 UPDATED: Read buffer timeout from environment config instead of hardcoded 1000ms
mongoose.set("bufferTimeoutMS", dbConfig.mongo.bufferTimeoutMS);

export const mcqConnection = dbConfig.mongo.mcqUri
    ? mongoose.createConnection()
    : null;

export const cqConnection = dbConfig.mongo.cqUri
    ? mongoose.createConnection()
    : null;

const records = {
    main: {
        connection: mongoose.connection,
        uri: dbConfig.mongo.mainUri,
        options: mainConnectionOptions,
        connect: () => mongoose.connect(dbConfig.mongo.mainUri, mainConnectionOptions),
        attempts: 0,
        lastConnectedAt: null,
        lastError: null,
        inFlight: null,
        retryLoop: null,
    },
    mcq: {
        connection: mcqConnection,
        uri: dbConfig.mongo.mcqUri,
        options: secondaryConnectionOptions,
        attempts: 0,
        lastConnectedAt: null,
        lastError: null,
        inFlight: null,
        retryLoop: null,
        connect() {
            return mcqConnection.openUri(this.uri, this.options);
        },
    },
    cq: {
        connection: cqConnection,
        uri: dbConfig.mongo.cqUri,
        options: secondaryConnectionOptions,
        attempts: 0,
        lastConnectedAt: null,
        lastError: null,
        inFlight: null,
        retryLoop: null,
        connect() {
            return cqConnection.openUri(this.uri, this.options);
        },
    },
};

const componentNames = {
    main: "MongoDB",
    mcq: "MongoDB-MCQ",
    cq: "MongoDB-CQ",
};

for (const [name, record] of Object.entries(records)) {
    if (!record.connection) continue;
    record.connection.on("error", (error) => {
        record.lastError = error?.name || "MongoDB connection error";
        AppLogger.error(`${name.toUpperCase()} database connection error.`, error, {
            component: componentNames[name],
        });
    });
    record.connection.on("connected", () => {
        record.lastConnectedAt = new Date().toISOString();
        record.lastError = null;
        AppLogger.info(`${name.toUpperCase()} database connection established.`, {
            component: componentNames[name],
        });
    });
    record.connection.on("disconnected", () => {
        AppLogger.warn(`${name.toUpperCase()} database connection disconnected.`, {
            component: componentNames[name],
        });
    });
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const getRetryDelay = (attempt) => {
    const backoff = Math.min(
        RETRY_INITIAL_DELAY_MS * (2 ** Math.max(0, attempt - 1)),
        RETRY_MAX_DELAY_MS
    );
    return Math.min(
        RETRY_MAX_DELAY_MS,
        Math.round(backoff * (0.8 + Math.random() * 0.4))
    );
};

const waitForConnectionEvent = (connection, eventName) => new Promise((resolve, reject) => {
    let timer;
    const cleanup = () => {
        clearTimeout(timer);
        connection.removeListener("connected", onConnected);
        connection.removeListener("disconnected", onDisconnected);
        connection.removeListener("error", onError);
    };
    const onConnected = () => {
        cleanup();
        resolve(true);
    };
    const onDisconnected = () => {
        if (eventName !== "disconnected") return;
        cleanup();
        resolve(false);
    };
    const onError = (error) => {
        cleanup();
        reject(error);
    };
    connection.on("connected", onConnected);
    connection.on("disconnected", onDisconnected);
    connection.on("error", onError);
    timer = setTimeout(() => {
        cleanup();
        reject(new Error("Timed out waiting for MongoDB connection state to change."));
    }, 15000);
    if (eventName === "connected" && connection.readyState === 1) onConnected();
    if (eventName === "disconnected" && connection.readyState === 0) onDisconnected();
});

const connectOnce = async (name) => {
    const record = records[name];
    if (!record.uri || !record.connection) {
        return false;
    }
    if (record.connection.readyState === 1) {
        return true;
    }
    if (record.inFlight) {
        return record.inFlight;
    }
    if (record.connection.readyState === 2) {
        const connectionAttempt = waitForConnectionEvent(record.connection, "connected");
        record.inFlight = connectionAttempt.finally(() => {
            record.inFlight = null;
        });
        return record.inFlight;
    }
    if (record.connection.readyState === 3) {
        await waitForConnectionEvent(record.connection, "disconnected");
        return connectOnce(name);
    }
    record.attempts += 1;
    record.inFlight = record.connect()
        .then(() => {
            record.lastConnectedAt = new Date().toISOString();
            record.lastError = null;
            return true;
        })
        .catch(async (error) => {
            record.lastError = error?.name || "MongoDB connection error";
            if (record.connection.readyState === 0 && record.connection.getClient()) {
                await record.connection.close(true);
            }
            throw error;
        })
        .finally(() => {
            record.inFlight = null;
        });
    return record.inFlight;
};

const retryUntilConnected = (name) => {
    const record = records[name];
    if (record.retryLoop || !record.uri || !record.connection) {
        return record.retryLoop;
    }
    record.retryLoop = (async () => {
        let delay = getRetryDelay(record.attempts);
        while (!shuttingDown && record.connection.readyState !== 1) {
            await wait(delay);
            if (shuttingDown || record.connection.readyState === 1) break;
            try {
                await connectOnce(name);
            } catch (error) {
                delay = getRetryDelay(record.attempts);
                AppLogger.warn(`${name.toUpperCase()} database is unavailable; retrying automatically.`, {
                    component: componentNames[name],
                    attempt: record.attempts,
                    retryInMs: delay,
                    errorName: error?.name,
                });
            }
        }
    })().finally(() => {
        record.retryLoop = null;
    });
    return record.retryLoop;
};

const connectSecondaryDB = async (name) => {
    const record = records[name];
    if (!record.connection) {
        AppLogger.warn(`${name.toUpperCase()} database URI is not configured; models use the main database.`, {
            component: componentNames[name],
        });
        return;
    }
    try {
        await connectOnce(name);
    } catch (error) {
        AppLogger.warn(`${name.toUpperCase()} database is unavailable; the service will continue and retry in the background.`, {
            component: componentNames[name],
            errorName: error?.name,
        });
        retryUntilConnected(name);
    }
};

export const connectMainDB = async () => {
    if (!records.main.uri) {
        throw new Error("MONGODB_MAIN_URI or MONGODB_URI must be configured.");
    }
    while (!shuttingDown) {
        try {
            await connectOnce("main");
            AppLogger.info("Main database connection established.", { component: "MongoDB" });
            return true;
        } catch (error) {
            const delay = getRetryDelay(records.main.attempts);
            AppLogger.error("Main database is unavailable; retrying automatically.", error, {
                component: "MongoDB",
                attempt: records.main.attempts,
                retryInMs: delay,
            });
            await wait(delay);
        }
    }
    return false;
};

export const connectMcqDB = () => connectSecondaryDB("mcq");
export const connectCqDB = () => connectSecondaryDB("cq");

export const connectDB = async () => {
    await connectMainDB();
    await Promise.all([connectMcqDB(), connectCqDB()]);
};

const readyStateNames = ["disconnected", "connected", "connecting", "disconnecting"];

const getConnectionStatus = async (name) => {
    const record = records[name];
    if (!record.connection || !record.uri) {
        return {
            name,
            status: "not_configured",
            readyState: "not_configured",
            attempts: 0,
            lastConnectedAt: null,
            lastError: null,
        };
    }
    const readyState = readyStateNames[record.connection.readyState] || "unknown";
    let status = readyState;
    let lastError = record.lastError;
    if (readyState === "connected") {
        let timeout;
        try {
            await Promise.race([
                record.connection.db.admin().command({ ping: 1 }),
                new Promise((_, reject) => {
                    timeout = setTimeout(() => reject(new Error("Database health check timed out.")), 4000);
                }),
            ]);
            status = "connected";
        } catch (error) {
            status = "disconnected";
            lastError = error?.name || "Database health check failed";
        } finally {
            clearTimeout(timeout);
        }
    }
    return {
        name,
        status,
        readyState,
        attempts: record.attempts,
        lastConnectedAt: record.lastConnectedAt,
        lastError,
    };
};

export const getMongoConnectionHealth = async () => Promise.all(
    Object.keys(records).map((name) => getConnectionStatus(name))
);

export const retryMongoConnection = async (name) => {
    const record = records[name];
    if (!record) {
        throw new Error("Unknown MongoDB connection.");
    }
    if (!record.uri || !record.connection) {
        return getConnectionStatus(name);
    }
    connectOnce(name).catch((error) => {
        AppLogger.warn(`Admin-triggered ${name.toUpperCase()} database retry failed.`, {
            component: componentNames[name],
            errorName: error?.name,
        });
    });
    retryUntilConnected(name);
    return getConnectionStatus(name);
};

export const closeDB = async () => {
    shuttingDown = true;
    AppLogger.info("Initiating clean disconnection sequence for all MongoDB connections.", {
        component: "MongoDB",
    });
    const connections = Object.values(records)
        .map((record) => record.connection)
        .filter((connection) => connection && (connection.readyState !== 0 || connection.getClient()));
    await Promise.all(connections.map((connection) => connection.close()));
    AppLogger.info("All MongoDB connections closed cleanly.", { component: "MongoDB" });
};