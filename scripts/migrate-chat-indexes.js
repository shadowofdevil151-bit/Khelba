import mongoose from "mongoose";
import { dbConfig } from "../src/config/env.js";
import { Chat } from "../src/models/chat.model.js";
import { Message } from "../src/models/chat.model.js";

const messageCollection = Message.collection;
const messageIndexes = await messageCollection.indexes();

const hasChatHistoryIndex = messageIndexes.some(
    (index) =>
        index.key &&
        index.key.chatKey === 1 &&
        index.key.createdAt === -1
);

if (!hasChatHistoryIndex) {
    console.info("Creating compound index on Message collection...");
    await messageCollection.createIndex(
        { chatKey: 1, createdAt: -1 },
        { name: "chatKey_1_createdAt_-1" }
    );
    console.info("Message compound index created successfully.");
} else {
    console.info("Message compound index already exists.");
}

const isSingleFieldIndex = (index, field) => {
    const entries = Object.entries(index.key || {});
    return entries.length === 1 && entries[0][0] === field && entries[0][1] === 1;
};

const run = async () => {
    Chat.schema.set("autoIndex", false);
    await mongoose.connect(dbConfig.mongo.uri);
    const collection = Chat.collection;
    const duplicateChatKeys = await collection.aggregate([
        { $match: { chatKey: { $type: "string" } } },
        { $group: { _id: "$chatKey", count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
        { $limit: 5 }
    ]).toArray();

    if (duplicateChatKeys.length) {
        throw new Error(
            `Cannot create unique chatKey index; duplicate keys exist: ${duplicateChatKeys.map(({ _id }) => _id).join(", ")}`
        );
    }

    let indexes = await collection.indexes();
    const chatKeyIndex = indexes.find((index) => isSingleFieldIndex(index, "chatKey"));
    if (chatKeyIndex && (chatKeyIndex.unique !== true || chatKeyIndex.sparse !== true)) {
        await collection.dropIndex(chatKeyIndex.name);
    }
    if (!chatKeyIndex || chatKeyIndex.unique !== true || chatKeyIndex.sparse !== true) {
        await collection.createIndex({ chatKey: 1 }, { unique: true, sparse: true, name: "chatKey_1" });
    }

    indexes = await collection.indexes();
    for (const index of indexes.filter((candidate) =>
        isSingleFieldIndex(candidate, "participants") && candidate.unique === true
    )) {
        await collection.dropIndex(index.name);
    }

    indexes = await collection.indexes();
    if (!indexes.some((index) => isSingleFieldIndex(index, "participants") && index.unique !== true)) {
        await collection.createIndex({ participants: 1 }, { name: "participants_1" });
    }

    console.info("Chat indexes migrated. Chat documents were not modified.");
    // console.log(dbConfig.mongo.chats.getIndexes())
};

run()
    .catch((error) => {
        console.error("Chat index migration failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });
