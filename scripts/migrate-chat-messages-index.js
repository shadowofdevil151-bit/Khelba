import mongoose from "mongoose";
import { dbConfig } from "../src/config/env.js";
import { Message } from "../src/models/chat.model.js";

const run = async () => {
    // Prevent Mongoose from trying to auto-create other indexes
    Message.schema.set("autoIndex", false);
    await mongoose.connect(dbConfig.mongo.uri);

    const collection = Message.collection;
    const indexName = "chatKey_1_createdAt_-1";

    const indexes = await collection.indexes();
    const exists = indexes.some(idx => idx.name === indexName);

    if (!exists) {
        console.log("🚀 Creating critical index on Message collection...");
        await collection.createIndex(
            { chatKey: 1, createdAt: -1 },
            { name: indexName }
        );
        console.log("✅ Index created successfully.");
    } else {
        console.log("✅ Index already exists.");
    }

    await mongoose.disconnect();
};

run().catch((error) => {
    console.error("❌ Chat message index migration failed:", error.message);
    process.exitCode = 1;
});