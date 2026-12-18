// src/routes/index.js
import express from "express";
import { authRouter } from "../modules/auth/auth.routes.js";
import { battleRouter } from "../modules/battle/battle.routes.js";
import { academicRouter } from "../modules/academic/academic.routes.js";
import { notificationRouter } from "../modules/notification/notification.routes.js";
import { userRouter } from "../modules/user/user.routes.js";
import { chatRouter } from "../modules/chat/chat.routes.js";
import { friendBattleRouter } from "../modules/battle-friend/battle-friend.routes.js";
import { leaderboardRouter } from "../modules/leaderboard/leaderboard.routes.js";
import adminRouter from "../modules/admin/admin.routes.js";
import badgeRouter from "../modules/profile/badges/badge.routes.js";
import { publicRouter } from "../modules/public/public.routes.js"; // 👈 ADD THIS

export const mainRouter = express.Router();

mainRouter.use('/auth', authRouter);
mainRouter.use('/battle', battleRouter);
mainRouter.use('/academic', academicRouter);
mainRouter.use('/notifications', notificationRouter);
mainRouter.use('/users', userRouter);
mainRouter.use('/chat', chatRouter);
mainRouter.use('/friend-battles', friendBattleRouter);
mainRouter.use('/leaderboard', leaderboardRouter);
mainRouter.use('/badges', badgeRouter);
mainRouter.use('/admin', adminRouter);
mainRouter.use('/public', publicRouter); // 👈 ADD THIS