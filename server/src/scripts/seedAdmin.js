import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { Staff } from "../models/Staff.js";
import { AuditLog } from "../models/AuditLog.js";

async function seedAdmin() {
  const username = (env.ADMIN_USERNAME || process.env.ADMIN_USERNAME || "").trim().toLowerCase();
  const password = env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || "";

  if (!username) {
    console.error("[SEED ERROR] ADMIN_USERNAME is missing from environment variables.");
    process.exit(1);
  }

  if (!password || password.length < 12) {
    console.error(
      `[SEED ERROR] ADMIN_PASSWORD must be a strong password with at least 12 characters. Provided length: ${password.length}`
    );
    process.exit(1);
  }

  try {
    console.log("[SEED] Connecting to MongoDB Atlas...");
    await mongoose.connect(env.MONGODB_URI);
    console.log("[SEED] MongoDB connected successfully.");

    const hashedPassword = await bcrypt.hash(password, 12);
    const email = `${username}@campus.edu`;

    let admin = await Staff.findOne({ username });

    if (admin) {
      admin.password = hashedPassword;
      admin.role = "admin";
      admin.mustChangePassword = true;
      admin.failedLoginAttempts = 0;
      admin.lockUntil = null;
      admin.isActive = true;
      await admin.save();
      console.log(`[SEED SUCCESS] Existing admin user '${username}' updated (mustChangePassword=true).`);
    } else {
      admin = await Staff.create({
        username,
        name: "Campus Administrator",
        email,
        password: hashedPassword,
        role: "admin",
        department: "Administration",
        mustChangePassword: true,
        failedLoginAttempts: 0,
        lockUntil: null,
        isActive: true,
      });
      console.log(`[SEED SUCCESS] Initial admin user '${username}' created (mustChangePassword=true).`);
    }

    await AuditLog.create({
      actorId: admin._id,
      actorRole: "admin",
      action: "SEED_ADMIN_USER",
      targetType: "Staff",
      targetId: admin._id.toString(),
      details: { username, email },
    });

    await mongoose.disconnect();
    console.log("[SEED] Disconnected from database. Seed complete.");
    process.exit(0);
  } catch (error) {
    console.error("[SEED FAILED]", error);
    process.exit(1);
  }
}

seedAdmin();
