import nodemailer from "nodemailer";
import { AppLogger } from "../../utils/logger.js";
import { mailConfig } from "../../config/env.js";

const emailUser = mailConfig.smtp.user;
const emailPass = mailConfig.smtp.pass;
const emailFrom = mailConfig.from;
const COMPONENT_NAME = "email-handler";

// ==========================================
// 1. PRIMARY: Resend (High Deliverability)
// ==========================================
const createResendTransport = () => {
    if (!process.env.RESEND_API_KEY) return null;
    return nodemailer.createTransport({
        host: "smtp.resend.com",
        secure: true,
        auth: {
            user: "resend", // Resend uses "resend" as the username
            pass: process.env.RESEND_API_KEY
        },
        pool: true,
        maxConnections: 2,
        maxMessages: 100,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
    });
};

// ==========================================
// 2. FALLBACK: Gmail (Reliable Backup)
// ==========================================
const createGmailTransport = () => {
    return nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: emailUser,
            pass: emailPass,
        },
        pool: true,
        maxConnections: 2,
        maxMessages: 50,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
    });
};

const primaryTransport = createResendTransport();
const fallbackTransport = createGmailTransport();

if (primaryTransport) {
    AppLogger.info("Primary Email Transport: Resend (Active)", { component: COMPONENT_NAME });
} else {
    AppLogger.warn("Primary Email Transport: Resend (Disabled - No API Key). Using Gmail only.", { component: COMPONENT_NAME });
}

// ==========================================
// 3. FALLBACK LOGIC
// ==========================================
const sendWithFallback = async (mailOptions) => {
    // Try Primary (Resend) first
    if (primaryTransport) {
        try {
            return await primaryTransport.sendMail(mailOptions);
        } catch (error) {
            AppLogger.warn("Primary email transport failed. Attempting fallback...", { 
                component: COMPONENT_NAME, 
                error: error.message 
            });
            // Fall through to Gmail
        }
    }
    
    // Fallback to Gmail
    if (fallbackTransport) {
        return await fallbackTransport.sendMail(mailOptions);
    }
    
    throw new Error("All email transports are unavailable.");
};

// ==========================================
// 4. BEAUTIFUL HTML TEMPLATES
// ==========================================
const baseTemplate = (title, preheader, content) => `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
    <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f4f4f7;">
        <tr>
            <td align="center" style="padding: 40px 0;">
                <table role="presentation" style="width: 100%; max-width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                    <!-- Header -->
                    <tr>
                        <td style="background-color: #111827; padding: 30px; text-align: center;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">Khelba</h1>
                            <p style="margin: 8px 0 0; color: #9ca3af; font-size: 14px;">${preheader}</p>
                        </td>
                    </tr>
                    <!-- Content -->
                    <tr>
                        <td style="padding: 40px 30px; color: #374151; font-size: 16px; line-height: 1.6;">
                            ${content}
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #f9fafb; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                            <p style="margin: 0; color: #6b7280; font-size: 12px;">
                                &copy; ${new Date().getFullYear()} Khelba. All rights reserved.<br>
                                If you didn't request this, please ignore this email.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
`;

const getVerificationHtml = (url) => baseTemplate(
    "Verify Your Email",
    "Welcome to the arena!",
    `
    <h2 style="margin: 0 0 20px; color: #111827; font-size: 22px;">Welcome to Khelba! 🎉</h2>
    <p style="margin: 0 0 24px;">You're just one step away from joining the ultimate quiz battle arena. To secure your account, please verify your email address by clicking the button below.</p>
    <table role="presentation" style="width: 100%; margin: 30px 0; border-collapse: collapse;">
        <tr>
            <td align="center">
                <a href="${url}" target="_blank" style="display: inline-block; background-color: #111827; color: #ffffff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
                    Verify My Email
                </a>
            </td>
        </tr>
    </table>
    <p style="margin: 0; color: #6b7280; font-size: 14px;">
        <strong>Link expires in 15 minutes.</strong><br>
        If the button doesn't work, copy and paste this link into your browser:<br>
        <span style="word-break: break-all; color: #4f46e5;">${url}</span>
    </p>
    `
);

const getResetHtml = (url) => baseTemplate(
    "Reset Your Password",
    "Account Security",
    `
    <h2 style="margin: 0 0 20px; color: #111827; font-size: 22px;">Password Reset Request 🔒</h2>
    <p style="margin: 0 0 24px;">We received a request to reset the password for your Khelba account. Click the button below to choose a new password.</p>
    <table role="presentation" style="width: 100%; margin: 30px 0; border-collapse: collapse;">
        <tr>
            <td align="center">
                <a href="${url}" target="_blank" style="display: inline-block; background-color: #111827; color: #ffffff; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
                    Reset Password
                </a>
            </td>
        </tr>
    </table>
    <p style="margin: 0; color: #6b7280; font-size: 14px;">
        <strong>Link expires in 15 minutes.</strong><br>
        If you didn't request this, you can safely ignore this email. Your password will remain unchanged.
    </p>
    `
);

// ==========================================
// 5. EXPORTED FUNCTIONS
// ==========================================
export const sendVerificationEmail = async ({ email, verificationUrl } = {}) => {
    if (!email || !email.includes("@")) {
        throw new Error(`Invalid recipient address provided: "${email}"`);
    }
    if (!verificationUrl || !verificationUrl.startsWith("http")) {
        throw new Error("Invalid verification URL provided.");
    }
    const maskedEmail = email.replace(/(?<=.).(?=.*@)/g, "*");
    
    // or 'onboarding@resend.dev' if you are just testing.
    const mailOptions = {
        from: emailFrom,
        to: email,
        subject: "Verify Your Email Address - Khelba",
        text: `Welcome to Khelba!\n\nPlease verify your email address by copying and pasting this link into your browser:\n\n${verificationUrl}\n\nThis link expires in 15 minutes.`,
        html: getVerificationHtml(verificationUrl)
    };

    try {
        const info = await sendWithFallback(mailOptions);
        AppLogger.info("Verification email delivered successfully", {
            component: COMPONENT_NAME,
            messageId: info.messageId,
            recipient: maskedEmail,
        });
        return info;
    } catch (error) {
        AppLogger.error("Mailer encountered a delivery execution failure for verification", error, {
            component: COMPONENT_NAME,
            recipient: maskedEmail,
        });
        throw error;
    }
};

export const sendPasswordResetEmail = async ({ email, resetUrl } = {}) => {
    if (!email || !email.includes("@")) {
        throw new Error(`Invalid recipient address provided: "${email}"`);
    }
    if (!resetUrl || !resetUrl.startsWith("http")) {
        throw new Error("Invalid reset URL provided.");
    }
    const maskedEmail = email.replace(/(?<=.).(?=.*@)/g, "*");
    
    const mailOptions = {
        from: emailFrom,
        to: email,
        subject: "Reset Your Password - Khelba",
        text: `Reset Password: \n\nSubmit reset password verification by copying and pasting this link into your browser:\n\n${resetUrl}\n\nThis link expires in 15 minutes.`,
        html: getResetHtml(resetUrl)
    };

    try {
        const info = await sendWithFallback(mailOptions);
        AppLogger.info("Password reset email delivered successfully", {
            component: COMPONENT_NAME,
            messageId: info.messageId,
            recipient: maskedEmail,
        });
        return info;
    } catch (error) {
        AppLogger.error("Mailer encountered a delivery execution failure for password reset", error, {
            component: COMPONENT_NAME,
            recipient: maskedEmail,
        });
        throw error;
    }
};