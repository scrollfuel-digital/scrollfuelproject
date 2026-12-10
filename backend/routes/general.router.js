import express from "express";
import {
  applyCareer,
  ContactForm,
  getCareerApplications,
  rejectApplication,
  getContactMessages,
  markContactRead,
} from "../controllers/controller.js";
import uploadResume from "../middleware/uploadResume.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = express.Router();

// Public submission routes
router.post("/apply", uploadResume.single("resume"), applyCareer);
router.post("/contact", ContactForm);

// Admin-only management routes
router.get("/career", requireAuth, requireAdmin, getCareerApplications);
router.delete("/career/reject/:id", requireAuth, requireAdmin, rejectApplication);
router.get("/contacts", requireAuth, requireAdmin, getContactMessages);
router.put("/contacts/read/:id", requireAuth, requireAdmin, markContactRead);

export default router;
