import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import UserModel from "../models/UserModel.js";

dotenv.config();

const NEW_PASSWORD = "ScrollFuel@Admin2024!";

await mongoose.connect(process.env.MONGO_URL, { dbName: "ScrollfuelWebsite" });

const admin = await UserModel.findOne({ email: "admin@scrollfuel.in" }).select("+passwordHash");

if (!admin) {
  console.error("No admin found with email admin@scrollfuel.in");
  process.exit(1);
}

admin.passwordHash = await bcrypt.hash(NEW_PASSWORD, 12);
await admin.save();

console.log("✅ Admin password reset successfully!");
console.log("   Email:    admin@scrollfuel.in");
console.log("   Password: " + NEW_PASSWORD);

await mongoose.disconnect();
process.exit(0);
