// src/modules/public/public.user.controller.js
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { PublicUserService } from "./public.user.service.js";

export const PublicUserController = {
    search: asyncHandler(async (req, res) => {
        const { username } = req.query;
        const data = await PublicUserService.search(username);
        return res.status(200).json(new ApiResponse(200, data, "Users found."));
    }),
    getProfile: asyncHandler(async (req, res) => {
        const data = await PublicUserService.getProfile(req.params.userId);
        return res.status(200).json(new ApiResponse(200, data, "Profile loaded."));
    })
};