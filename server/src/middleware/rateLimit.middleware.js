import rateLimit from "express-rate-limit";
import { ApiError } from "../utils/ApiError.js";
import { AuditLog } from "../models/AuditLog.js";

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(
      new ApiError(
        429,
        "Too many authentication attempts, please try again after 15 minutes."
      )
    );
  },
});

/**
 * Staff login rate limiter:
 * 100 attempts in development/demo mode, 5 attempts in strict production
 */
export const staffLoginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === "production" && process.env.DEMO_MODE !== "true" ? 5 : 100,
  validate: false,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const ip =
      req.ip ||
      req.headers["x-forwarded-for"] ||
      req.socket?.remoteAddress ||
      "unknown_ip";
    const username = (
      req.body?.username ||
      req.body?.email ||
      "anonymous"
    )
      .trim()
      .toLowerCase();
    return `${ip}:${username}`;
  },
  handler: async (req, res, next) => {
    const username = (
      req.body?.username ||
      req.body?.email ||
      "anonymous"
    )
      .trim()
      .toLowerCase();

    try {
      await AuditLog.create({
        actorId: null,
        actorRole: "anonymous",
        action: "STAFF_LOGIN_RATE_LIMITED",
        targetType: "Staff",
        targetId: username,
        details: {
          ip: req.ip || "",
          username,
          message: "Rate limit exceeded (5 attempts per 15 minutes)",
        },
        ipAddress: req.ip || "",
        userAgent: req.get("user-agent") || "",
      });
    } catch (_) {
      // Best effort audit logging
    }

    next(
      new ApiError(
        429,
        "Too many login attempts for this user. Please try again after 15 minutes."
      )
    );
  },
});
