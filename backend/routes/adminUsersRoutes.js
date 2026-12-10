import express from "express";
import {
  createAdminAccount,
  deleteUserById,
  getAdminUserStats,
  getUserById,
  getUsers,
  updateUserStatus,
} from "../controllers/adminUsersController.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = express.Router();

// All admin user management routes require verified authentication AND ADMIN role
router.use(requireAuth, requireAdmin);

router.get("/stats", getAdminUserStats);
router.get("/users", getUsers);
router.post("/users/create-admin", createAdminAccount);
router.get("/users/:id", getUserById);
router.patch("/users/:id/status", updateUserStatus);
router.delete("/users/:id", deleteUserById);

export default router;
