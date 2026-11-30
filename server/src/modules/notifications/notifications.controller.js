import { notificationsService } from "./notifications.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

export const getNotifications = asyncHandler(async (req, res) => {
  const { page, limit, isRead } = req.query;
  const result = await notificationsService.getUserNotifications(
    req.user._id,
    { page, limit, isRead }
  );
  return new ApiResponse(
    200,
    "Notifications retrieved successfully",
    result
  ).send(res);
});

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationsService.markNotificationRead(
    req.params.id,
    req.user._id
  );
  return new ApiResponse(
    200,
    "Notification marked as read",
    notification
  ).send(res);
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationsService.markAllRead(req.user._id);
  return new ApiResponse(200, result.message, result).send(res);
});

export const triggerInactivityAlerts = asyncHandler(async (req, res) => {
  const { daysThreshold, department } = req.body;
  const result = await notificationsService.generateInactivityAlerts(
    daysThreshold || 7,
    department || req.user.department || "CSE"
  );
  return new ApiResponse(
    200,
    `Inactivity scan completed: ${result.alertsGenerated} alerts dispatched`,
    result
  ).send(res);
});
