import mongoose from "mongoose";
import Redis from "ioredis";
import { dbConfig } from "../src/config/env.js";
import { User } from "../src/models/user.model.js";
import { BATTLE_BOT_POOL_KEY } from "../src/modules/battle/battle.constants.js";

// Clean, realistic Bangladeshi usernames (no random numbers, looks like a real person's handle)
const BOT_USERNAMES = [
    "RafiqulIslam", "ImRafiq", "NusratJahan", "TanvirAhmed",
    "SadiaAkter", "MehediHasan", "TasnimAra", "Shuvo",
    "Fahim", "Jannatul", "Arif", "Sumaiya",
    "Rakib", "Nabila", "Sakib", "Rumana",
    "Imran", "Farhana", "Riad", "Ayesha",
    "Kamal", "Tania", "Biplob", "Mitu",
    "Sajib", "Rina", "Asif", "Nadia",
    "Rahim", "Shirin", "Jahid", "Tariq"
];

const EDUCATION_LEVELS = ["SSC", "HSC"];
const EDUCATION_STREAMS = ["SCIENCE", "ARTS", "COMMERCE"];

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

async function seedBots() {
    try {
        console.log("🔌 Connecting to Main MongoDB...");
        await mongoose.connect(dbConfig.mongo.mainUri || dbConfig.mongo.uri);
        console.log("✅ MongoDB connected.");

        console.log("🔌 Connecting to Redis...");
        // Auto-fix for local Windows dev: if .env says 'redis://redis', change to localhost
        let redisUrl = dbConfig.redis.url;
        if (redisUrl.includes("redis://redis")) {
            redisUrl = redisUrl.replace("redis://redis", "redis://127.0.0.1");
            console.log("   ⚠️ Auto-corrected Redis URL to localhost for local execution.");
        }

        const redis = new Redis(redisUrl, {
            maxRetriesPerRequest: 3, // Fail fast if Redis is down locally
            connectTimeout: 2000
        });

        await redis.ping();
        console.log("✅ Redis connected.");

        const botIds = [];

        console.log(`🤖 Ensuring ${BOT_USERNAMES.length} realistic bot users exist in MongoDB...`);
        for (const username of BOT_USERNAMES) {
            let bot = await User.findOne({ username });

            if (!bot) {
                // MongoDB automatically generates a concrete, unique 24-character ObjectId here.
                bot = await User.create({
                    username,
                    email: `${username.toLowerCase()}@khelba.local`,
                    password: "Khelba@123",
                    provider: "LOCAL",
                    role: "MEMBER",
                    tier: "FREE",
                    isEmailVerified: true,
                    status: "ACTIVE",
                    profile: {
                        education_level: getRandom(EDUCATION_LEVELS),
                        education_year: getRandomInt(1, 2),
                        education_stream: getRandom(EDUCATION_STREAMS)
                    },
                    avatar: {
                        publicId: null,
                        // 'avataaars' generates human-like stylized portraits based on the username seed
                        url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}&backgroundColor=b6e3f4,c0aede,d1d4f9`,
                        mimeType: "image/svg+xml"
                    }
                });
                console.log(`   ➕ Created bot: ${bot.username} | Concrete ID: ${bot._id}`);
            } else {
                console.log(`   ✓ Bot already exists: ${bot.username} | Concrete ID: ${bot._id}`);
            }

            // We push the ACTUAL, CONCRETE MongoDB ObjectId that was just generated or found
            botIds.push(bot._id.toString());
        }

        console.log("🧹 Clearing existing bot pool in Redis to prevent duplicates...");
        await redis.del(BATTLE_BOT_POOL_KEY);

        console.log("📦 Adding concrete bot IDs to Redis battle:bots:available set...");
        if (botIds.length > 0) {
            await redis.sadd(BATTLE_BOT_POOL_KEY, ...botIds);
            console.log(`✅ Successfully added ${botIds.length} concrete bot IDs to Redis.`);
        }

        console.log("🎉 Realistic bot seeding completed successfully!");

        await redis.quit();
        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.error("❌ Bot seeding failed:", error.message);
        process.exit(1);
    }
}

seedBots();