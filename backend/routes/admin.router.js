import express from "express";
import { adminLogin } from "../controllers/authController.js";
import { adminLoginLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// Public admin signup is strictly disabled for security
router.post("/signup", (_req, res) => {
  res.status(403).json({
    success: false,
    message: "Public administrator registration is disabled.",
  });
});

// Legacy alias kept compatible with strict ADMIN role validation
router.post("/login", adminLoginLimiter, adminLogin);

export default router;
