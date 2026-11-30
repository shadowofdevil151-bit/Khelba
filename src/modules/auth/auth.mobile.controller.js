import { asyncHandler } from "../../middlewares/asyncHandler.middleware.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import { AuthService } from "./auth.service.js";
import { User } from "../../models/user.model.js";
import { consumeMobileGoogleCode, isAllowedMobileRedirect } from "../../utils/mobileGoogleAuth.js";

export const AuthMobileController = {
    googleExchange: asyncHandler(async (req, res) => {
        const { code, redirect } = req.body || {};
        const userId = await consumeMobileGoogleCode({ code, redirect });
        if (!userId) {
            throw new ApiError(400, "লগইন কোডের মেয়াদ শেষ বা কোডটি সঠিক নয়। আবার চেষ্টা করুন.");
        }
        if (!isAllowedMobileRedirect(redirect)) {
            throw new ApiError(400, "Invalid mobile redirect.");
        }
        const user = await User.findById(userId);
        if (!user) {
            throw new ApiError(400, "ব্যবহারকারী পাওয়া যায়নি.");
        }
        const sessionDetails = {
            userAgent: req.headers["user-agent"] || "unknown",
            ipAddress: req.ip || req.socket.remoteAddress || "unknown"
        };

        const result = await AuthService.handleGoogleSession(user, sessionDetails);

        // NEW: Handle mandatory password setup for mobile
        if (result.requiresPasswordSetup) {
            return res.status(200).json(new ApiResponse(200, {
                requiresPasswordSetup: true,
                setupToken: result.setupToken,
                email: result.email
            }, "Password setup required."));
        }

        return res.status(200).json(new ApiResponse(200, {
            accessToken: result.accessToken,
            refreshToken: result.rawRefreshToken,
            userProfile: result.userProfile
        }, "Google login successful."));
    })
};
