import mongoose from "mongoose";
import { dbConfig } from "../src/config/env.js";
import { AppLogger } from "../src/utils/logger.js";

const run = async () => {
    AppLogger.info("Starting Main DB production index sync...");
    await mongoose.connect(dbConfig.mongo.mainUri);
    const mainDb = mongoose.connection.db;

    // These are the ONLY indexes your app needs to manage.
    // MCQ/CQ are read-only and managed externally.
    const mainIndexes = [
        // Users
        { collection: "users", index: { email: 1 }, options: { unique: true } },
        { collection: "users", index: { username: 1 }, options: { unique: true } },
        { collection: "users", index: { oauthId: 1 }, options: { unique: true, sparse: true } },
        { collection: "users", index: { role: 1, createdAt: -1 } },
        { collection: "users", index: { status: 1, createdAt: -1 } },
        // Sessions
        { collection: "sessions", index: { user: 1, isValid: 1 } },
        { collection: "sessions", index: { hashedRefreshToken: 1 }, options: { sparse: true } },
        { collection: "sessions", index: { expiresAt: 1 }, options: { expireAfterSeconds: 0 } },
        // Battle Histories
        { collection: "battlehistories", index: { battleId: 1 }, options: { unique: true } },
        { collection: "battlehistories", index: { createdAt: 1, winner: 1 } },
        { collection: "battlehistories", index: { players: 1, createdAt: -1 } },
        // Battle Reports
        { collection: "battlereports", index: { user_id: 1 }, options: { unique: true } },
        { collection: "battlereports", index: { battle_points: -1, user_id: 1 } },
        { collection: "battlereports", index: { "streak.currentStreak": -1 } },
        { collection: "battlereports", index: { "battle_count.win": -1 } },
        // Notifications
        { collection: "notifications", index: { recipient: 1, createdAt: -1 } },
        { collection: "notifications", index: { recipient: 1, seen: 1, createdAt: -1 } },
        { collection: "notifications", index: { recipient: 1, type: 1, createdAt: -1 } },
        // Audit Logs
        { collection: "auditlogs", index: { action: 1 } },
        { collection: "auditlogs", index: { createdAt: -1 } },
        // Academic Reports
        { collection: "academicsubjectreports", index: { user_id: 1, subject_code: 1 }, options: { unique: true } },
        // Badges
        { collection: "badgestates", index: { badgeSlug: 1 }, options: { unique: true } },
        { collection: "badgestates", index: { "holders.userId": 1 } },
        { collection: "badgehistories", index: { badgeSlug: 1, createdAt: -1 } },
    ];

    for (const { collection, index, options } of mainIndexes) {
        await mainDb.collection(collection).createIndex(index, options || {});
    }

    AppLogger.info("✅ Main DB indexes synced successfully.");
    await mongoose.disconnect();
    process.exit(0);
};

run().catch((err) => {
    console.error("❌ Index creation failed:", err);
    process.exit(1);
});