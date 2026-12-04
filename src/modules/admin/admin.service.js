// src/modules/admin/admin.service.js
import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { User } from "../../models/user.model.js";
import { AuditLog } from "../../models/auditLog.model.js";
import { Session } from "../../models/session.model.js";
import { GET_USER_ROLES, GET_USER_STATUS } from "../../constants/user.constants.js";
import { revokeUserBadgeCache } from "../profile/badges/badge.redis.js";
import { CacheService } from "../../services/cache.service.js";
import { CACHE_KEYS } from "../../constants/cache.constants.js";

const logAction = async (adminId, action, targetUserId, metadata, req) => {
    await AuditLog.create({
        adminId,
        action,
        targetUserId,
        metadata,
        ipAddress: req.ip || req.socket?.remoteAddress || null,
        userAgent: req.headers["user-agent"] || null
    });
};

export const AdminService = {
    async listUsers({ page = 1, limit = 20, search, role, status }) {
        const filter = {};
        if (role) filter.role = role;
        if (status) filter.status = status;
        if (search) {
            const regex = new RegExp(`^${search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i");
            filter.$or = [{ username: regex }, { email: regex }];
        }
        const [users, total] = await Promise.all([
            User.find(filter).select("_id username email role status tier avatar createdAt").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
            User.countDocuments(filter)
        ]);
        return { users, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
    },

    async updateUserStatus(adminId, targetUserId, newStatus, req) {
        if (String(adminId) === String(targetUserId)) throw new ApiError(400, "You cannot change your own status.").asWarn();
        const targetUser = await User.findById(targetUserId).select("_id role status");
        if (!targetUser) throw new ApiError(404, "Target user not found.");
        if (targetUser.role === GET_USER_ROLES.ADMIN && newStatus !== GET_USER_STATUS.ACTIVE) throw new ApiError(403, "Cannot restrict or ban another admin account.").asWarn();

        const previousStatus = targetUser.status;
        targetUser.status = newStatus;
        await targetUser.save();

        if (newStatus === GET_USER_STATUS.BANNED || newStatus === GET_USER_STATUS.RESTRICTED) {
            await revokeUserBadgeCache(targetUserId);
            // 🚀 OPTIMIZATION: Instantly wipe their auth cache so they are kicked out immediately
            await CacheService.del(CACHE_KEYS.AUTH_USER(targetUserId));
        }

        if (newStatus === GET_USER_STATUS.BANNED) {
            await Session.updateMany({ user: targetUserId, isValid: true }, { $set: { isValid: false } });
            await User.updateOne({ _id: targetUserId }, { $inc: { tokenVersion: 1 } });
        }

        await logAction(adminId, `USER_${newStatus}`, targetUserId, { previousStatus }, req);
        return { userId: targetUserId, status: newStatus };
    },

    async updateUserRole(adminId, targetUserId, newRole, req) {
        if (String(adminId) === String(targetUserId)) throw new ApiError(400, "You cannot change your own role.").asWarn();
        const targetUser = await User.findById(targetUserId).select("_id role");
        if (!targetUser) throw new ApiError(404, "Target user not found.");
        const previousRole = targetUser.role;
        if (previousRole === newRole) throw new ApiError(400, "User already has this role.").asWarn();

        targetUser.role = newRole;
        await targetUser.save();

        // 🚀 OPTIMIZATION: Wipe auth cache so role changes take effect immediately
        await CacheService.del(CACHE_KEYS.AUTH_USER(targetUserId));

        const actionType = newRole === GET_USER_ROLES.ADMIN ? "ROLE_PROMOTED" : "ROLE_DEMOTED";
        await logAction(adminId, actionType, targetUserId, { previousRole }, req);
        return { userId: targetUserId, role: newRole };
    },

    async listAuditLogs({ page = 1, limit = 50, action, adminId, targetUserId, startDate, endDate }) {
        const filter = {};
        if (action) filter.action = action;
        if (adminId) filter.adminId = adminId;
        if (targetUserId) filter.targetUserId = targetUserId;
        if (startDate || endDate) {
            filter.createdAt = {};
            if (startDate) filter.createdAt.$gte = new Date(startDate);
            if (endDate) filter.createdAt.$lte = new Date(endDate);
        }
        const [logs, total] = await Promise.all([
            AuditLog.aggregate([
                { $match: filter },
                { $lookup: { from: User.collection.name, localField: "adminId", foreignField: "_id", as: "adminDoc" } },
                { $lookup: { from: User.collection.name, localField: "targetUserId", foreignField: "_id", as: "targetDoc" } },
                { $unwind: { path: "$adminDoc", preserveNullAndEmptyArrays: true } },
                { $unwind: { path: "$targetDoc", preserveNullAndEmptyArrays: true } },
                { $project: { adminId: { _id: "$adminDoc._id", username: "$adminDoc.username" }, targetUserId: { _id: "$targetDoc._id", username: "$targetDoc.username" }, action: 1, metadata: 1, ipAddress: 1, userAgent: 1, createdAt: 1, updatedAt: 1 } },
                { $sort: { createdAt: -1 } },
                { $skip: (page - 1) * limit },
                { $limit: limit }
            ]),
            AuditLog.countDocuments(filter)
        ]);
        return { logs, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
    }
};