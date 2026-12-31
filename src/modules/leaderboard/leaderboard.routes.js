import { Router } from "express";
import { authenticateUser, optionalAuthenticateUser } from "../../middlewares/auth.middleware.js";
import { LeaderboardController } from "./leaderboard.controller.js";

export const leaderboardRouter = Router();

leaderboardRouter.get("/", LeaderboardController.top);

// Guests can load the dashboard (mine: null -> zeros). Logged-in users get
// their own stats because the token is parsed when present.
leaderboardRouter.get("/dashboard", optionalAuthenticateUser, LeaderboardController.dashboard);

leaderboardRouter.get("/me", authenticateUser, LeaderboardController.me);