/**
 * Bulletproof message normalization for chat sockets and HTTP history.
 * Handles any payload shape, nested objects, and guarantees string IDs.
 */

const TEXT_FIELDS = ["text", "body", "content", "msg", "msgText", "messageText", "message"];
const SENDER_FIELDS = ["sender", "senderId", "from", "actor", "userId", "user_id", "author"];
const ID_FIELDS = ["_id", "id", "messageId", "message_id"];
const TIME_FIELDS = ["createdAt", "timestamp", "created_at", "time", "sentAt", "date"];

function findField(source, fields) {
  if (!source || typeof source !== "object") return undefined;
  for (const field of fields) {
    if (source[field] !== undefined && source[field] !== null && source[field] !== "") {
      return source[field];
    }
  }
  return undefined;
}

export function extractMessageText(message) {
  if (typeof message === "string") return message;
  if (!message || typeof message !== "object") return undefined;
  
  const directText = findField(message, TEXT_FIELDS);
  if (typeof directText === "string") return directText;
  
  // Recursively check nested payloads
  for (const field of ["payload", "data", "message"]) {
    if (message[field] && typeof message[field] === "object") {
      const nestedText = extractMessageText(message[field]);
      if (typeof nestedText === "string") return nestedText;
    }
  }
  return undefined;
}

export function normalizeMessage(message, fallback = {}) {
  const source = message && typeof message === "object" ? message : {};
  
  // Unwrap common nested structures (e.g., socket payloads)
  const nested = [source.data, source.payload, source.message]
    .find((value) => value && typeof value === "object") || {};
    
  const combined = { ...nested, ...source };
  
  // Extract fields with fallbacks
  const id = findField(combined, ID_FIELDS) || fallback._id;
  const sender = findField(combined, SENDER_FIELDS) || fallback.sender;
  const text = extractMessageText(source) || fallback.text || findField(combined, TEXT_FIELDS) || "";
  const createdAt = findField(combined, TIME_FIELDS) || fallback.createdAt;

  return {
    ...combined,
    // GUARANTEE: Always coerce to string to prevent strict equality failures
    _id: id != null ? String(id) : undefined,
    sender: sender != null ? String(sender) : undefined,
    text: String(text),
    createdAt: createdAt || new Date().toISOString()
  };
}

export function messageKey(message) {
  if (!message) return "";
  if (message._id) return String(message._id);
  return `${message.sender || ""}:${message.createdAt || ""}:${message.text || ""}`;
}

export function mergeMessages(current, incoming) {
  const unique = new Map();
  const allMessages = [
    ...(Array.isArray(current) ? current : []), 
    ...(Array.isArray(incoming) ? incoming : [])
  ];
  
  for (const message of allMessages) {
    const normalized = normalizeMessage(message);
    // Skip completely empty/invalid messages to prevent rendering ghosts
    if (!normalized.sender && !normalized.text) continue; 
    unique.set(messageKey(normalized), normalized);
  }
  
  return [...unique.values()].sort((a, b) => {
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    return timeA - timeB;
  });
}