import { Router } from "express";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { LeaderboardController } from "./leaderboard.controller.js";

export const leaderboardRouter = Router();

leaderboardRouter.get("/", LeaderboardController.top);

// ✅ FIX: Removed authenticateUser so guests can load the dashboard leaderboard
leaderboardRouter.get("/dashboard", LeaderboardController.dashboard);

leaderboardRouter.get("/me", authenticateUser, LeaderboardController.me);