import { Router } from "express";
import { authenticateUser } from "../../../middlewares/auth.middleware.js";
import { verifyAdmin } from "../../../middlewares/admin.middleware.js";
import {
  getChampionsHandler,
  getBadgeHistoryHandler,
  getMyBadgesHandler,
  updateMyBadgeStyleHandler,
  setManualBadgeHandler,
  triggerBadgeEvaluationHandler,
} from "./badge.controller.js";

const router = Router();

// Public / Authenticated Showcase & Throne Log
router.get("/champions", authenticateUser, getChampionsHandler);
router.get("/history", authenticateUser, getBadgeHistoryHandler);

// Current User Profile Badges & Equipped Aura Style
router.get("/me", authenticateUser, getMyBadgesHandler);
router.patch("/me/style", authenticateUser, updateMyBadgeStyleHandler);

// Creator / Admin Controls (Architect assignment, maxHolders scaling, manual eval trigger)
// router.put("/admin/:badgeSlug", authenticateUser, verifyAdmin, setManualBadgeHandler);
// router.post("/admin/evaluate", authenticateUser, verifyAdmin, triggerBadgeEvaluationHandler);

export default router;