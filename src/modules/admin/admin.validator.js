import { z } from "zod";
import { VALID_USER_ROLES, VALID_USER_STATUSES } from "../../constants/user.constants.js";
import { ARCHITECT_MAX_HOLDERS, BADGE_SLUGS } from "../profile/badges/badge.config.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ObjectId");
const subjectCode = z.string().trim().min(1).max(32);
const chapter = z.coerce.number().int().positive();

export const AdminValidator = {
  listUsers: z.object({
    body: z.object({}),
    query: z.object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(20),
      search: z.string().trim().max(50).optional(),
      role: z.enum(VALID_USER_ROLES).optional(),
      status: z.enum(VALID_USER_STATUSES).optional()
    }),
    params: z.object({})
  }),
  updateUserStatus: z.object({
    body: z.object({ status: z.enum(VALID_USER_STATUSES) }),
    query: z.object({}),
    params: z.object({ userId: objectId })
  }),
  updateUserRole: z.object({
    body: z.object({ role: z.enum(VALID_USER_ROLES) }),
    query: z.object({}),
    params: z.object({ userId: objectId })
  }),
  setManualBadge: z.object({
    body: z.object({
      userIds: z.array(objectId).max(ARCHITECT_MAX_HOLDERS),
      maxHolders: z.coerce.number().int().positive().max(ARCHITECT_MAX_HOLDERS).optional(),
      metricValue: z.coerce.number().optional()
    }),
    query: z.object({}),
    params: z.object({ badgeSlug: z.literal(BADGE_SLUGS.ARCHITECT) })
  }),
  removeManualBadgeHolder: z.object({
    body: z.object({}),
    query: z.object({}),
    params: z.object({
      badgeSlug: z.literal(BADGE_SLUGS.ARCHITECT),
      userId: objectId
    })
  }),
  // UPDATED: Added advanced filters for audit logs
  listAuditLogs: z.object({
    body: z.object({}),
    query: z.object({
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(50),
      action: z.string().optional(),
      adminId: objectId.optional(),
      targetUserId: objectId.optional(),
      startDate: z.string().datetime().optional(),
      endDate: z.string().datetime().optional()
    }),
    params: z.object({})
  }),
  // NEW TIER 1 & 2 VALIDATORS
  forceCancelBattle: z.object({ body: z.object({}), query: z.object({}), params: z.object({ battleId: z.string().min(1) }) }),
  clearUserBattleLock: z.object({ body: z.object({}), query: z.object({}), params: z.object({ userId: objectId }) }),
  getUnverifiedQuestions: z.object({
    body: z.object({}),
    query: z.object({
      type: z.enum(["mcq", "cq"]).default("mcq"),
      page: z.coerce.number().int().positive().default(1),
      limit: z.coerce.number().int().positive().max(100).default(20),
      subject_code: subjectCode.optional(),
      chapter: chapter.optional()
    }),
    params: z.object({})
  }),
  bulkUpdateVerification: z.object({
    body: z.object({
      type: z.enum(["mcq", "cq"]).default("mcq"),
      question_ids: z.array(objectId).min(1).max(100),
      status: z.enum(["verified", "rejected", "flagged"]),
      note: z.string().trim().max(500).optional()
    }),
    query: z.object({}),
    params: z.object({})
  }),
  getUserSupportData: z.object({ body: z.object({}), query: z.object({}), params: z.object({ userId: objectId }) }),
  broadcastAnnouncement: z.object({ body: z.object({ message: z.string().trim().min(1).max(500) }), query: z.object({}), params: z.object({}) }),
  retryDatabaseConnection: z.object({
    body: z.object({}),
    query: z.object({}),
    params: z.object({ database: z.enum(["main", "mcq", "cq"]) })
  })
};