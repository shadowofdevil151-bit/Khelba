import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "./asyncHandler.middleware.js";
import { GET_USER_ROLES } from "../constants/user.constants.js";

export const verifyAdmin = asyncHandler(async (req, res, next) => {
  if (!req.user || req.user.role !== GET_USER_ROLES.ADMIN) {
    throw new ApiError(403, "Access denied. Admin privileges required.").asWarn();
  }
  next();
});