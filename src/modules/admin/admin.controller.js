import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { AdminService } from "./admin.service.js";
import { AuditLog } from "../../models/auditLog.model.js";
import { removeManualBadgeHolder, setManualBadgeHolders } from "../profile/badges/badge.service.js";
import { runDailyBadgeEvaluation } from "../profile/badges/badge.cron.js";

import { AdminHealthService } from "./admin.health.service.js";
import { AdminBattleService } from "./admin.battle.service.js";
import { AdminContentService } from "./admin.content.service.js";
import { AdminSupportService } from "./admin.support.service.js";
import { broadcastAnnouncement } from "./admin.announcement.js";


export const AdminController = {
    listUsers: asyncHandler(async (req, res) => {
        const result = await AdminService.listUsers(req.query);
        return res.status(200).json(new ApiResponse(200, result, "Users fetched successfully."));
    }),

    updateUserStatus: asyncHandler(async (req, res) => {
        const result = await AdminService.updateUserStatus(req.user._id, req.params.userId, req.body.status, req);
        return res.status(200).json(new ApiResponse(200, result, `User status updated to ${req.body.status}.`));
    }),

    updateUserRole: asyncHandler(async (req, res) => {
        const result = await AdminService.updateUserRole(req.user._id, req.params.userId, req.body.role, req);
        return res.status(200).json(new ApiResponse(200, result, `User role updated to ${req.body.role}.`));
    }),

    setManualBadge: asyncHandler(async (req, res) => {
        const { badgeSlug } = req.params;
        const { userIds, maxHolders, metricValue } = req.body;

        const result = await setManualBadgeHolders({ badgeSlug, userIds, maxHolders, metricValue });

        await AuditLog.create({
            adminId: req.user._id,
            action: "BADGE_MANUAL_SET",
            metadata: { badgeSlug, userIds, maxHolders, metricValue },
            ipAddress: req.ip || req.socket?.remoteAddress,
            userAgent: req.headers["user-agent"]
        });

        return res.status(200).json(new ApiResponse(200, result, `Badge '${badgeSlug}' manually updated.`));
    }),

    removeManualBadgeHolder: asyncHandler(async (req, res) => {
        const { badgeSlug, userId } = req.params;
        const result = await removeManualBadgeHolder(userId);

        await AuditLog.create({
            adminId: req.user._id,
            action: "BADGE_MANUAL_REMOVED",
            targetUserId: userId,
            metadata: { badgeSlug, removed: result.removed },
            ipAddress: req.ip || req.socket?.remoteAddress,
            userAgent: req.headers["user-agent"]
        });

        return res.status(200).json(new ApiResponse(200, result, `Badge '${badgeSlug}' removed from user.`));
    }),

    triggerBadgeEvaluation: asyncHandler(async (req, res) => {
        const force = Boolean(req.body?.force);
        const result = await runDailyBadgeEvaluation({ force });

        await AuditLog.create({
            adminId: req.user._id,
            action: "BADGE_EVALUATION_TRIGGERED",
            metadata: { force },
            ipAddress: req.ip || req.socket?.remoteAddress,
            userAgent: req.headers["user-agent"]
        });

        return res.status(200).json(new ApiResponse(200, result, "Badge evaluation executed."));
    }),

    listAuditLogs: asyncHandler(async (req, res) => {
        const result = await AdminService.listAuditLogs(req.query);
        return res.status(200).json(new ApiResponse(200, result, "Audit logs fetched successfully."));
    }),
    getSystemHealth: asyncHandler(async (req, res) => {
        const health = await AdminHealthService.getSystemHealth();
        return res.status(200).json(new ApiResponse(200, health, "System health retrieved."));
    }),

    getDatabaseHealth: asyncHandler(async (req, res) => {
        const databases = await AdminHealthService.getDatabaseHealth();
        return res.status(200).json(new ApiResponse(200, { databases }, "Database health retrieved."));
    }),

    retryDatabaseConnection: asyncHandler(async (req, res) => {
        const { database } = req.params;
        const result = await AdminHealthService.retryDatabaseConnection(database);
        const statusCode = result.status === "connected"
            ? 200
            : result.status === "connecting"
                ? 202
                : 503;

        await AuditLog.create({
            adminId: req.user._id,
            action: "DATABASE_CONNECTION_RETRY",
            metadata: { database, status: result.status },
            ipAddress: req.ip || req.socket?.remoteAddress,
            userAgent: req.headers["user-agent"]
        });

        const message = result.status === "connected"
            ? `${database.toUpperCase()} database connection is healthy.`
            : result.status === "connecting"
                ? `${database.toUpperCase()} database retry started.`
                : `${database.toUpperCase()} database is still unavailable. Automatic retries will continue.`;
        return res.status(statusCode).json(new ApiResponse(statusCode, result, message));
    }),

    getActiveBattles: asyncHandler(async (req, res) => {
        const battles = await AdminBattleService.getActiveBattles();
        return res.status(200).json(new ApiResponse(200, battles, "Active battles retrieved."));
    }),

    forceCancelBattle: asyncHandler(async (req, res) => {
        const result = await AdminBattleService.forceCancelBattle(req.params.battleId);
        await AuditLog.create({ adminId: req.user._id, action: "BATTLE_FORCE_CANCELLED", metadata: req.params, ipAddress: req.ip, userAgent: req.headers["user-agent"] });
        return res.status(200).json(new ApiResponse(200, result, "Battle force cancel executed."));
    }),

    clearUserBattleLock: asyncHandler(async (req, res) => {
        const result = await AdminBattleService.clearUserBattleLock(req.params.userId);
        await AuditLog.create({ adminId: req.user._id, action: "USER_BATTLE_LOCK_CLEARED", targetUserId: req.params.userId, ipAddress: req.ip, userAgent: req.headers["user-agent"] });
        return res.status(200).json(new ApiResponse(200, result, "User battle lock cleared."));
    }),

    getUnverifiedQuestions: asyncHandler(async (req, res) => {
        const result = await AdminContentService.getUnverifiedQuestions({
            ...req.query,
            subjectCode: req.query.subject_code
        });
        return res.status(200).json(new ApiResponse(200, result, "Unverified questions retrieved."));
    }),

    bulkUpdateVerification: asyncHandler(async (req, res) => {
        const { type, question_ids, status, note } = req.body;
        const result = await AdminContentService.bulkUpdateVerification({ type, questionIds: question_ids, status, note, adminId: req.user._id });
        await AuditLog.create({ adminId: req.user._id, action: "CONTENT_BULK_VERIFIED", metadata: { type, count: question_ids.length, status }, ipAddress: req.ip, userAgent: req.headers["user-agent"] });
        return res.status(200).json(new ApiResponse(200, result, "Questions verification updated."));
    }),

    getUserSupportData: asyncHandler(async (req, res) => {
        const data = await AdminSupportService.getUserSupportData(req.params.userId);
        return res.status(200).json(new ApiResponse(200, data, "User support data retrieved."));
    }),

    broadcastAnnouncement: asyncHandler(async (req, res) => {
        const { message } = req.body;
        const result = broadcastAnnouncement(message);
        await AuditLog.create({ adminId: req.user._id, action: "ANNOUNCEMENT_BROADCASTED", metadata: { message }, ipAddress: req.ip, userAgent: req.headers["user-agent"] });
        return res.status(200).json(new ApiResponse(200, result, "Announcement broadcasted."));
    }),
    recalculateAcademicChapters: asyncHandler(async (req, res) => {
        const result = await AdminContentService.recalculateAcademicChapters();
        await AuditLog.create({
            adminId: req.user._id,
            action: "ACADEMIC_CHAPTERS_RECALCULATED",
            metadata: result,
            ipAddress: req.ip || req.socket?.remoteAddress,
            userAgent: req.headers["user-agent"]
        });
        return res.status(200).json(new ApiResponse(200, result, "Academic chapters recalculated successfully."));
    }),
    
};