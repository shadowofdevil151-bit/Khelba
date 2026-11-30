// src/modules/admin/admin.announcement.js
import { getBattleNamespace, getChatNamespace, getNotificationNamespace } from "../../socket/index.js";

export const broadcastAnnouncement = (message) => {
  const payload = { message, timestamp: new Date().toISOString() };
  const results = {};
  
  try { getBattleNamespace().emit("admin:announcement", payload); results.battle = "sent"; } 
  catch { results.battle = "namespace_unavailable"; }
  
  try { getChatNamespace().emit("admin:announcement", payload); results.chat = "sent"; } 
  catch { results.chat = "namespace_unavailable"; }
  
  try { getNotificationNamespace().emit("admin:announcement", payload); results.notification = "sent"; } 
  catch { results.notification = "namespace_unavailable"; }
  
  return results;
};