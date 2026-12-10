import express from "express";
import passport from "passport";
import {
  adminLogin,
  changePassword,
  confirmGoogleLink,
  deleteAccount,
  disconnectGoogle,
  forgotPassword,
  getMe,
  googleCallback,
  login,
  logout,
  resendVerification,
  resetPassword,
  signup,
  updateProfile,
  verifyEmail,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import {
  adminLoginLimiter,
  loginLimiter,
  passwordResetLimiter,
  sensitiveActionLimiter,
  signupLimiter,
} from "../middleware/rateLimiter.js";
import { signEphemeralToken } from "../utils/authTokens.js";

const router = express.Router();

const getClientUrl = () =>
  (process.env.FRONTEND_URL || process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");

const ensureGoogleConfigured = (_req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(503).json({
      success: false,
      message: "Google OAuth is not configured on the server.",
    });
  }
  next();
};

// Public User Auth & Separate Admin Login
router.post("/signup", signupLimiter, signup);
router.post("/login", loginLimiter, login);
router.post("/admin-login", adminLoginLimiter, adminLogin);
router.post("/logout", logout);

// Password reset & Email verification
router.post("/forgot-password", passwordResetLimiter, forgotPassword);
router.post("/reset-password", passwordResetLimiter, resetPassword);
router.post("/verify-email", sensitiveActionLimiter, verifyEmail);
router.post("/resend-verification", requireAuth, sensitiveActionLimiter, resendVerification);

// Authenticated Account Management (both USER and ADMIN access own account)
router.get("/me", requireAuth, getMe);
router.put("/profile", requireAuth, sensitiveActionLimiter, updateProfile);
router.put("/change-password", requireAuth, sensitiveActionLimiter, changePassword);
router.delete("/delete-account", requireAuth, sensitiveActionLimiter, deleteAccount);

// Google OAuth Flows (USER only)
router.get("/google", ensureGoogleConfigured, (req, res, next) => {
  const state = signEphemeralToken({ action: "login" }, "10m");
  passport.authenticate("google", {
    scope: ["profile", "email"],
    state,
    session: false,
  })(req, res, next);
});

router.get("/google/link", ensureGoogleConfigured, requireAuth, (req, res, next) => {
  if (req.user.role === "ADMIN") {
    return res.redirect(`${getClientUrl()}/admin/dashboard?error=admin_google_disabled`);
  }
  const state = signEphemeralToken(
    { action: "link", userId: req.user.id },
    "10m"
  );
  passport.authenticate("google", {
    scope: ["profile", "email"],
    state,
    prompt: "select_account",
    session: false,
  })(req, res, next);
});

router.get("/google/reauth", ensureGoogleConfigured, requireAuth, (req, res, next) => {
  const state = signEphemeralToken(
    { action: "reauth", userId: req.user.id },
    "10m"
  );
  passport.authenticate("google", {
    scope: ["profile", "email"],
    state,
    prompt: "select_account",
    session: false,
  })(req, res, next);
});

router.get(
  "/google/callback",
  ensureGoogleConfigured,
  (req, res, next) => {
    passport.authenticate("google", {
      session: false,
      failureRedirect: `${getClientUrl()}/login?error=google_auth_failed`,
    })(req, res, next);
  },
  googleCallback
);

router.post("/google/confirm-link", sensitiveActionLimiter, confirmGoogleLink);
router.delete("/google/disconnect", requireAuth, sensitiveActionLimiter, disconnectGoogle);

export default router;
