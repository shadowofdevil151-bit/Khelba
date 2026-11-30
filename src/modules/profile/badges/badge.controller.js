import { ApiResponse } from "../../../utils/ApiResponse.js";
import { asyncHandler } from "../../../middlewares/asyncHandler.middleware.js";
import {
  getUserBadgeProfile,
  updateEquippedBadgeStyle,
  getChampionsShowcase,
  getRecentBadgeHistory,
  setManualBadgeHolders,
} from "./badge.service.js";
import { runDailyBadgeEvaluation } from "./badge.cron.js";

export const getChampionsHandler = asyncHandler(async (req, res) => {
  const champions = await getChampionsShowcase();
  return res
    .status(200)
    .json(new ApiResponse(200, champions, "Champions list fetched successfully."));
});

export const getBadgeHistoryHandler = asyncHandler(async (req, res) => {
  const { limit, badgeSlug } = req.query;
  const history = await getRecentBadgeHistory({ limit, badgeSlug });
  return res
    .status(200)
    .json(new ApiResponse(200, history, "Badge history fetched successfully."));
});

export const getMyBadgesHandler = asyncHandler(async (req, res) => {
  const userId = req.user?._id || req.user?.id;
  const badgeProfile = await getUserBadgeProfile(userId);
  return res
    .status(200)
    .json(new ApiResponse(200, badgeProfile, "User badges fetched successfully."));
});

export const updateMyBadgeStyleHandler = asyncHandler(async (req, res) => {
  const userId = req.user?._id || req.user?.id;
  const { activeBadgeStyle } = req.body;

  const updated = await updateEquippedBadgeStyle(userId, activeBadgeStyle);
  return res
    .status(200)
    .json(new ApiResponse(200, updated, "Active badge style updated."));
});

export const setManualBadgeHandler = asyncHandler(async (req, res) => {
  const { badgeSlug } = req.params;
  const { userIds, maxHolders, metricValue } = req.body;

  const updated = await setManualBadgeHolders({
    badgeSlug,
    userIds,
    maxHolders,
    metricValue,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, updated, `Badge '${badgeSlug}' updated.`));
});

export const triggerBadgeEvaluationHandler = asyncHandler(async (req, res) => {
  const force = Boolean(req.body?.force);
  const result = await runDailyBadgeEvaluation({ force });
  return res
    .status(200)
    .json(new ApiResponse(200, result, "Badge evaluation executed."));
});