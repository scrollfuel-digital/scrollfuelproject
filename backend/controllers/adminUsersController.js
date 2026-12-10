import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import UserModel from "../models/UserModel.js";
import { serializeSafeUser, validatePasswordStrength } from "../utils/authTokens.js";

const escapeRegex = (str = "") => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* ================= ADMIN USER STATS ================= */
export const getAdminUserStats = async (_req, res) => {
  try {
    const [totalUsers, activeUsers, inactiveUsers, googleUsers, emailUsers, adminCount] =
      await Promise.all([
        UserModel.countDocuments({}),
        UserModel.countDocuments({ isActive: true }),
        UserModel.countDocuments({ isActive: false }),
        UserModel.countDocuments({ authProviders: "google" }),
        UserModel.countDocuments({ authProviders: "email" }),
        UserModel.countDocuments({ role: "ADMIN" }),
      ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        googleUsers,
        emailUsers,
        adminCount,
      },
    });
  } catch (error) {
    console.error("Admin User Stats Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch user statistics.",
    });
  }
};

/* ================= LIST USERS WITH SEARCH, FILTERS, PAGINATION ================= */
export const getUsers = async (req, res) => {
  try {
    const search = String(req.query.search || "").trim();
    const role = String(req.query.role || "ALL").toUpperCase();
    const status = String(req.query.status || "ALL").toUpperCase();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

    const query = {};

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [{ name: regex }, { email: regex }];
    }

    if (role === "USER" || role === "ADMIN") {
      query.role = role;
    }

    if (status === "ACTIVE") {
      query.isActive = true;
    } else if (status === "INACTIVE") {
      query.isActive = false;
    }

    const skip = (page - 1) * limit;

    const [users, total, totalUsers, activeUsers, googleUsers, adminCount] = await Promise.all([
      UserModel.find(query)
        // Select passwordHash & googleId ONLY on server to compute boolean flags, NEVER expose them
        .select("+passwordHash +googleId")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      UserModel.countDocuments(query),
      UserModel.countDocuments({}),
      UserModel.countDocuments({ isActive: true }),
      UserModel.countDocuments({ authProviders: "google" }),
      UserModel.countDocuments({ role: "ADMIN" }),
    ]);

    const safeUsers = users.map((u) => serializeSafeUser(u));

    return res.status(200).json({
      success: true,
      users: safeUsers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        totalUsers,
        activeUsers,
        googleUsers,
        adminCount,
      },
    });
  } catch (error) {
    console.error("Get Users Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users.",
    });
  }
};

/* ================= GET SINGLE USER ================= */
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const user = await UserModel.findById(id).select("+passwordHash +googleId");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user: serializeSafeUser(user),
    });
  } catch (error) {
    console.error("Get User By ID Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch user details.",
    });
  }
};

/* ================= ACTIVATE / DEACTIVATE USER ================= */
export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be a boolean value.",
      });
    }

    if (id === req.user.id && !isActive) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate your own administrator account.",
      });
    }

    const user = await UserModel.findById(id).select("+passwordHash +googleId");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    user.isActive = isActive;
    if (!isActive) {
      // Immediately revoke any active sessions when user is disabled
      user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    }
    await user.save();

    return res.status(200).json({
      success: true,
      message: `User account ${isActive ? "activated" : "deactivated"} successfully.`,
      user: serializeSafeUser(user),
    });
  } catch (error) {
    console.error("Update User Status Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update user status.",
    });
  }
};

/* ================= DELETE USER ================= */
export const deleteUserById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own administrator account.",
      });
    }

    const user = await UserModel.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role === "ADMIN") {
      const adminCount = await UserModel.countDocuments({ role: "ADMIN" });
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: "Cannot delete the last remaining administrator account.",
        });
      }
    }

    await UserModel.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "User account deleted successfully.",
    });
  } catch (error) {
    console.error("Delete User Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete user.",
    });
  }
};

/* ================= CREATE ADMIN (AUTHORIZED ADMIN ONLY) ================= */
export const createAdminAccount = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required.",
      });
    }

    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim().toLowerCase();

    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      return res.status(400).json({
        success: false,
        message: strengthError,
      });
    }

    const existing = await UserModel.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const admin = await UserModel.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      role: "ADMIN",
      authProviders: ["email"],
      isVerified: true,
      isActive: true,
      termsAccepted: true,
      termsAcceptedAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Administrator account created successfully.",
      user: serializeSafeUser({ ...admin.toObject(), _passwordSet: true }),
    });
  } catch (error) {
    console.error("Create Admin Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create administrator account.",
    });
  }
};
