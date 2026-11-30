import { Router } from "express";
import { AuthController } from "./auth.controller.js";
import { AuthValidator } from "../../validators/auth.validator.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { handleImageUpload } from "../../middlewares/upload.middleware.js";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import passport from "passport";
import { AuthMobileController } from "./auth.mobile.controller.js";
import {
    buildAppRedirect,
    isAllowedMobileRedirect,
    issueMobileGoogleCode,
    signMobileState,
    verifyMobileState
} from "../../utils/mobileGoogleAuth.js";
import { serverConfig } from "../../config/env.js";


export const authRouter = Router();

authRouter.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

authRouter.route("/register").post(handleImageUpload, validate(AuthValidator.registerSchema), AuthController.register);

authRouter.route("/login").post(validate(AuthValidator.loginSchema), AuthController.login);

authRouter.route("/refresh").post(AuthController.refreshSession);

authRouter.route("/logout").post(AuthController.logout);

authRouter.route("/logout-all").post(authenticateUser, AuthController.logoutAll);

authRouter.route("/forgot-password").post(validate(AuthValidator.forgotPasswordSchema), AuthController.forgotPassword);

authRouter.route("/reset-password/:token").post(validate(AuthValidator.resetPasswordSchema), AuthController.resetPassword);

authRouter.route("/change-password").post(authenticateUser, validate(AuthValidator.changePasswordSchema), AuthController.changePassword);

authRouter.route("/verify-email/:token").post(validate(AuthValidator.verifyEmailSchema), AuthController.verifyEmail);

authRouter.route("/send-verification-email").post(validate(AuthValidator.emailSchema), AuthController.sendEmailVerificationToken);

authRouter.get("/google", (req, res, next) => {
    if (req.query.client === "mobile") {
        const redirect = String(req.query.redirect || "");
        const state = String(req.query.state || "");
        if (!isAllowedMobileRedirect(redirect) || !/^[A-Za-z0-9_-]{16,128}$/.test(state)) {
            return res.status(400).send("Invalid mobile redirect");
        }
        const signedState = signMobileState({ redirect, state });
        return passport.authenticate("google", {
            scope: ["profile", "email"],
            session: false,
            state: signedState
        })(req, res, next);
    }
    return passport.authenticate("google", { scope: ["profile", "email"], session: false })(req, res, next);
});

authRouter.get("/google/callback", (req, res, next) => {
    const mobile = verifyMobileState(String(req.query.state || ""));
    if (mobile) {
        return passport.authenticate("google", { session: false }, async (error, user) => {
            if (error || !user) {
                return res.redirect(buildAppRedirect(mobile.redirect, {
                    error: "access_denied",
                    state: mobile.state
                }));
            }
            try {
                const code = await issueMobileGoogleCode({
                    userId: user._id,
                    redirect: mobile.redirect
                });
                return res.redirect(buildAppRedirect(mobile.redirect, {
                    code,
                    state: mobile.state
                }));
            } catch (callbackError) {
                return next(callbackError);
            }
        })(req, res, next);
    }
    return passport.authenticate("google", { failureRedirect: "/login", session: false }, (error, user) => {
        if (error || !user) {
            return res.redirect(`${serverConfig.frontendUrl}/login?error=Unauthorized`);
        }
        req.user = user;
        return AuthController.googleLoginCallback(req, res, next);
    })(req, res, next);
});

authRouter.post("/google/exchange", AuthMobileController.googleExchange);
authRouter.route("/set-password").post(validate(AuthValidator.setPasswordSchema), AuthController.setPassword);