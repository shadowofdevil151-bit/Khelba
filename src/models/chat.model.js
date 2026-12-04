// src/models/chat.model.js
import mongoose from "mongoose";
import { serverConfig } from "../config/env.js";

// 🚀 OPTIMIZATION: New dedicated collection for messages.
// This completely eliminates the $push + $slice write amplification on the Chat document.
const messageSchema = new mongoose.Schema({
    chatKey: { type: String, required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now }
}, { 
    timestamps: false,
    autoIndex: serverConfig.env !== "production" 
});

// Compound index for lightning-fast chat history retrieval
messageSchema.index({ chatKey: 1, createdAt: -1 });

export const Message = mongoose.model("Message", messageSchema);

const chatSchema = new mongoose.Schema({
    participants: { type: [mongoose.Schema.Types.ObjectId], required: true },
    chatKey: { type: String, required: true, unique: true, sparse: true },
    // 🛡️ LEGACY FALLBACK: Kept strictly for reading pre-migration data. 
    // New messages are NO LONGER written here.
    messages: { type: [new mongoose.Schema({
        sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        text: { type: String, required: true, maxlength: 500 },
        createdAt: { type: Date, default: Date.now }
    }, { _id: true })], default: [] }
}, { timestamps: true, autoIndex: serverConfig.env !== "production" });

chatSchema.index({ participants: 1 });

export const Chat = mongoose.model("Chat", chatSchema);