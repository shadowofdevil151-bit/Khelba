import { Router } from "express";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { verifyAdmin } from "../../middlewares/admin.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { AdminController } from "./admin.controller.js";
import { AdminValidator } from "./admin.validator.js";

const router = Router();
router.use(authenticateUser, verifyAdmin);

// --- Pillar A: User Management ---
router.get("/users", validate(AdminValidator.listUsers), AdminController.listUsers);
router.patch("/users/:userId/status", validate(AdminValidator.updateUserStatus), AdminController.updateUserStatus);
router.patch("/users/:userId/role", validate(AdminValidator.updateUserRole), AdminController.updateUserRole);
router.get("/users/:userId/support", validate(AdminValidator.getUserSupportData), AdminController.getUserSupportData); // TIER 2

// --- Pillar B: Badge & Economy Control ---
router.put("/badges/:badgeSlug", validate(AdminValidator.setManualBadge), AdminController.setManualBadge);
router.delete("/badges/:badgeSlug/holders/:userId", validate(AdminValidator.removeManualBadgeHolder), AdminController.removeManualBadgeHolder);
router.post("/badges/evaluate", AdminController.triggerBadgeEvaluation);

 // --- Pillar C: Content Moderation (TIER 1) ---
 router.get("/content/unverified", validate(AdminValidator.getUnverifiedQuestions), AdminController.getUnverifiedQuestions);
 router.post("/content/verify", validate(AdminValidator.bulkUpdateVerification), AdminController.bulkUpdateVerification);
 router.post("/content/recalculate-chapters", AdminController.recalculateAcademicChapters); // 🚀 NEW
 
// --- Pillar D: System Health & Battle Oversight (TIER 1) ---
router.get("/system/health", AdminController.getSystemHealth);
router.get("/system/databases", AdminController.getDatabaseHealth);
router.post("/system/databases/:database/retry", validate(AdminValidator.retryDatabaseConnection), AdminController.retryDatabaseConnection);
router.get("/battles/active", AdminController.getActiveBattles);
router.post("/battles/:battleId/cancel", validate(AdminValidator.forceCancelBattle), AdminController.forceCancelBattle);
router.post("/battles/users/:userId/clear-lock", validate(AdminValidator.clearUserBattleLock), AdminController.clearUserBattleLock);

// --- Tier 2: System Announcements ---
router.post("/announcements/broadcast", validate(AdminValidator.broadcastAnnouncement), AdminController.broadcastAnnouncement);

// --- Audit Logs ---
router.get("/audit-logs", validate(AdminValidator.listAuditLogs), AdminController.listAuditLogs);

export default router;