import mongoose from "mongoose";
import { redis } from "../../config/redis.js";
import { mainQueue } from "../../queues/main.queue.js";
import { getBattleSocketConnections } from "../../config/metrics.js";

export const AdminHealthService = {
  async getSystemHealth() {
    // 1. Node.js & Socket Metrics
    const mem = process.memoryUsage();
    const nodeMetrics = {
      uptimeSeconds: Math.floor(process.uptime()),
      memory: {
        rss: `${Math.round(mem.rss / 1024 / 1024)} MB`,
        heapTotal: `${Math.round(mem.heapTotal / 1024 / 1024)} MB`,
        heapUsed: `${Math.round(mem.heapUsed / 1024 / 1024)} MB`,
        external: `${Math.round(mem.external / 1024 / 1024)} MB`
      },
      connectedBattleSockets: getBattleSocketConnections()
    };

    // 2. Redis Metrics
    let redisMetrics = { status: "error", memory: null, keys: null, connectedClients: null };
    try {
      const [info, dbsize, clients] = await Promise.all([
        redis.info("memory"),
        redis.dbsize(),
        redis.clientList()
      ]);
      const usedMemMatch = info.match(/used_memory_human:([^\r\n]+)/);
      redisMetrics = {
        status: "ok",
        memory: usedMemMatch ? usedMemMatch[1] : "unknown",
        keys: dbsize,
        connectedClients: clients ? clients.length : 0
      };
    } catch (e) { /* Redis might be temporarily unreachable */ }

    // 3. BullMQ Metrics
    let queueMetrics = { status: "error", counts: {} };
    try {
      const counts = await mainQueue.getJobCounts();
      queueMetrics = { status: "ok", counts };
    } catch (e) { /* ignore */ }

    // 4. MongoDB Metrics
    let mongoMetrics = { status: "error", dataSize: null, collections: {} };
    try {
      const db = mongoose.connection.db;
      const stats = await db.stats();
      const collections = await db.listCollections().toArray();
      
      const collStats = {};
      for (const coll of collections) {
        const cStats = await db.collection(coll.name).stats();
        collStats[coll.name] = {
          count: cStats.count,
          size: `${Math.round(cStats.size / 1024 / 1024)} MB`,
          avgObjSize: cStats.avgObjSize
        };
      }
      
      mongoMetrics = {
        status: "ok",
        dataSize: `${Math.round(stats.dataSize / 1024 / 1024)} MB`,
        storageSize: `${Math.round(stats.storageSize / 1024 / 1024)} MB`,
        collections: collStats
      };
    } catch (e) { /* ignore */ }

    return { node: nodeMetrics, redis: redisMetrics, queue: queueMetrics, mongo: mongoMetrics };
  }
};