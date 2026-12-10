import express from "express";
import upload from "../middleware/upload.js";
import {
  createBlog,
  getBlogs,
  getBlogBySlug,
  getBlogById,
  updateBlog,
  deleteBlog,
} from "../controllers/blogController.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = express.Router();

// CREATE (Admin only)
router.post(
  "/",
  requireAuth,
  requireAdmin,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "hero_image", maxCount: 1 },
  ]),
  createBlog
);

// GET ALL (public lightweight list)
router.get("/", getBlogs);

// GET SINGLE BY SLUG (+ related) — must be BEFORE "/:id"
router.get("/slug/:slug", getBlogBySlug);

// GET SINGLE BY ID
router.get("/:id", getBlogById);

// UPDATE (Admin only)
router.put(
  "/:id",
  requireAuth,
  requireAdmin,
  upload.fields([
    { name: "image", maxCount: 1 },
    { name: "hero_image", maxCount: 1 },
  ]),
  updateBlog
);

// DELETE (Admin only)
router.delete("/:id", requireAuth, requireAdmin, deleteBlog);

export default router;
