import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { connectMainDB, closeDB } from "../src/config/db.js";
import { redis, closeRedis } from "../src/config/redis.js";
import { waitForRedisReady } from "../src/utils/waitForRedisReady.js";
import { User } from "../src/models/user.model.js";
import { seedBattleBots } from "../src/modules/battle/battle.bot-seeder.js";

async function runSeeder() {
    try {
        const connected = await connectMainDB();
        if (!connected) throw new Error("Main MongoDB connection did not start.");
        await waitForRedisReady(redis);
        const result = await seedBattleBots({ userModel: User, redisClient: redis });
        console.log("Battle bot pool synchronized:", result);
    } finally {
        const closeResults = await Promise.allSettled([closeDB(), closeRedis()]);
        for (const result of closeResults) {
            if (result.status === "rejected") {
                console.error("A bot seeder connection failed to close cleanly:", result.reason);
            }
        }
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    runSeeder().catch((error) => {
        console.error("Battle bot seeding failed:", error);
        process.exitCode = 1;
    });
}