import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { BattleService } from "./battle.service.js";
import { BattleAnalyticsService } from "./battle.analytics.service.js";

export const BattleController = {
    analytics: asyncHandler(async (req, res) => res.json(
        new ApiResponse(200, await BattleAnalyticsService.getForUser(req.user._id), "Battle analytics loaded.")
    )),
    start: asyncHandler(async (req, res) => {
        const result = await BattleService.start({
            user: req.user,
            subjectCode: req.body.subject_code,
            chapter: req.body.chapter,
            requestId: req.body.request_id
        });

        return res.status(result.statusCode).json(
            new ApiResponse(result.statusCode, result.data, result.message)
        );
    }),
    cancelSearch: asyncHandler(async (req, res) => {
        const result = await BattleService.cancelSearch({
            user: req.user,
            requestId: req.body.request_id
        });

        return res.status(result.statusCode).json(
            new ApiResponse(result.statusCode, result.data, result.message)
        );
    })
};
