import express from "express";
import { createJob, getAllJobs, updateJob, deleteJob } from "../controllers/jobController.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.get("/all", getAllJobs);
router.post("/create", requireAuth, requireAdmin, createJob);
router.put("/:id", requireAuth, requireAdmin, updateJob);
router.delete("/:id", requireAuth, requireAdmin, deleteJob);

export default router;
