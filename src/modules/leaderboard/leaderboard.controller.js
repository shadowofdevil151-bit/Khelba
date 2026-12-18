import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { LeaderboardService } from "./leaderboard.service.js";

export const LeaderboardController = {
    top: asyncHandler(async (req, res) => res.json(
        new ApiResponse(200, await LeaderboardService.top(), "Leaderboard loaded.")
    )),
    dashboard: asyncHandler(async (req, res) => {
        // ✅ FIX: Safely extract userId. If guest, it will be null.
        const userId = req.user?._id || null;
        res.json(new ApiResponse(200, await LeaderboardService.dashboard(userId), "Dashboard leaderboard loaded."));
    }),
    me: asyncHandler(async (req, res) => res.json(
        new ApiResponse(200, await LeaderboardService.me(req.user._id), "Leaderboard position loaded.")
    ))
};