// src/modules/public/public.academic.controller.js
import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { PublicAcademicService } from "./public.academic.service.js";

export const PublicAcademicController = {
    getTeaser: asyncHandler(async (req, res) => {
        const { subject_code, chapter, type, limit, unique, topic_id } = req.query;
        const data = await PublicAcademicService.getTeaser({
            subjectCode: subject_code,
            chapter,
            type,
            limit,
            unique,
            topicId: topic_id
        });
        return res.status(200).json(new ApiResponse(200, data, "Teaser fetched successfully."));
    }),
    getCatalogStats: asyncHandler(async (req, res) => {
        const { subject_codes } = req.query;
        const data = await PublicAcademicService.getCatalogStats({
            subjectCodes: subject_codes
        });
        return res.status(200).json(new ApiResponse(200, data, "Catalog stats fetched successfully."));
    })
};