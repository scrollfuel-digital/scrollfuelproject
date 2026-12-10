import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import UserModel from "../models/UserModel.js";

dotenv.config();

export const ensureInitialAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const initialPassword = process.env.ADMIN_INITIAL_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || "ScrollFuel Admin";

  if (!email || !initialPassword) {
    return { created: false, reason: "ADMIN_EMAIL or ADMIN_INITIAL_PASSWORD not set" };
  }

  const existingAdmin = await UserModel.findOne({ email });
  if (existingAdmin) {
    if (existingAdmin.role !== "ADMIN") {
      console.warn(
        `[Admin Seed] Account with email ${email} already exists with role ${existingAdmin.role}; skipping automatic promotion.`
      );
      return { created: false, reason: "Account exists with non-admin role" };
    }
    return { created: false, reason: "Admin already exists" };
  }

  const passwordHash = await bcrypt.hash(initialPassword, 12);
  await UserModel.create({
    name: adminName,
    email,
    passwordHash,
    role: "ADMIN",
    authProviders: ["email"],
    isVerified: true,
    isActive: true,
    termsAccepted: true,
    termsAcceptedAt: new Date(),
  });

  console.log(`[Admin Seed] Initial administrator created for ${email}`);
  return { created: true, email };
};

const runCliSeed = async () => {
  try {
    if (!process.env.MONGO_URL) {
      throw new Error("MONGO_URL is missing from environment variables.");
    }

    await mongoose.connect(process.env.MONGO_URL, {
      dbName: "ScrollfuelWebsite",
    });

    const result = await ensureInitialAdmin();
    if (!result.created) {
      console.log(`[Admin Seed] ${result.reason}`);
    }
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("[Admin Seed] Failed:", error.message);
    process.exit(1);
  }
};

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  runCliSeed();
}
