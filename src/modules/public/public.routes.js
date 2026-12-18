// src/modules/public/public.routes.js
import { Router } from "express";
import { PublicAcademicController } from "./public.academic.controller.js";
import { PublicUserController } from "./public.user.controller.js";

export const publicRouter = Router();

// Public Academic
publicRouter.get("/academic/teaser", PublicAcademicController.getTeaser);
publicRouter.get("/academic/catalog-stats", PublicAcademicController.getCatalogStats);

// Public Users
publicRouter.get("/users/search", PublicUserController.search);
publicRouter.get("/users/:userId/profile", PublicUserController.getProfile);