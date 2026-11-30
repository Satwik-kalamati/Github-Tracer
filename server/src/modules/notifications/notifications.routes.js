import { Router } from "express";
import * as notificationController from "./notifications.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { authorizeRoles } from "../../middleware/role.middleware.js";

const router = Router();

// Protect all notification routes with JWT authentication
router.use(authMiddleware);

// GET /api/notifications - List user's notifications & unread badge count
router.get("/", notificationController.getNotifications);

// POST /api/notifications/mark-all-read - Mark all as read
router.post("/mark-all-read", notificationController.markAllAsRead);

// PATCH /api/notifications/:id/read - Mark single notification as read
router.patch("/:id/read", notificationController.markAsRead);

// POST /api/notifications/inactivity-alerts - Trigger inactivity scan (Faculty/Coordinator/Admin)
router.post(
  "/inactivity-alerts",
  authorizeRoles("faculty", "coordinator", "admin"),
  notificationController.triggerInactivityAlerts
);

export default router;
