import express from "express";
import { getDashboardStats } from "../controllers/dashboardController.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.get("/stats", requireAuth, requireAdmin, getDashboardStats);

export default router;
