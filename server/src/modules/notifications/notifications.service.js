import { Notification } from "../../models/Notification.js";
import { Student } from "../../models/Student.js";
import { Contribution } from "../../models/Contribution.js";
import { ApiError } from "../../utils/ApiError.js";
import { logger } from "../../utils/logger.js";

export class NotificationsService {
  /**
   * Retrieves paginated notifications and unread counter for current user
   */
  async getUserNotifications(userId, { page = 1, limit = 10, isRead }) {
    const query = { recipientId: userId };
    if (isRead !== undefined) {
      query.isRead = isRead === "true" || isRead === true;
    }

    const currentPage = Math.max(1, parseInt(page, 10));
    const perPage = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const skip = (currentPage - 1) * perPage;

    const [notifications, totalCount, unreadCount] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(perPage)
        .lean(),
      Notification.countDocuments(query),
      Notification.countDocuments({ recipientId: userId, isRead: false }),
    ]);

    const totalPages = Math.ceil(totalCount / perPage) || 1;

    return {
      notifications,
      unreadCount,
      pagination: {
        page: currentPage,
        limit: perPage,
        totalCount,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPrevPage: currentPage > 1,
      },
    };
  }

  /**
   * Marks a notification as read
   */
  async markNotificationRead(notificationId, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, recipientId: userId },
      { isRead: true, readAt: new Date() },
      { new: true }
    );

    if (!notification) {
      throw new ApiError(404, "Notification not found.");
    }

    return notification;
  }

  /**
   * Marks all notifications as read for a user
   */
  async markAllRead(userId) {
    const result = await Notification.updateMany(
      { recipientId: userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    return {
      modifiedCount: result.modifiedCount,
      message: "All notifications marked as read.",
    };
  }

  /**
   * Creates and delivers a single notification
   */
  async createNotification({
    recipientId,
    type,
    title,
    message,
    data = {},
    priority = "normal",
  }) {
    return Notification.create({
      recipientId,
      type,
      title,
      message,
      data,
      priority,
    });
  }

  /**
   * Scans department students and dispatches alerts for students inactive >= daysThreshold
   */
  async generateInactivityAlerts(daysThreshold = 7, department = "CSE") {
    const thresholdDate = new Date();
    thresholdDate.setDate(thresholdDate.getDate() - parseInt(daysThreshold, 10));

    const students = await Student.find({
      department,
      role: "student",
      isActive: true,
    }).lean();

    const alertedStudents = [];

    for (const student of students) {
      // Find latest contribution with activity
      const latestContrib = await Contribution.findOne({
        studentId: student._id,
        totalContributions: { $gt: 0 },
      })
        .sort({ date: -1 })
        .lean();

      let isInactive = false;
      let daysInactive = 0;

      if (!latestContrib) {
        isInactive = true;
        daysInactive = 30; // Max default if never active
      } else {
        const lastDate = new Date(latestContrib.date);
        if (lastDate < thresholdDate) {
          isInactive = true;
          daysInactive = Math.floor(
            (Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
          );
        }
      }

      if (isInactive) {
        // Prevent duplicate unread alert within 3 days
        const threeDaysAgo = new Date();
        threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

        const recentAlert = await Notification.findOne({
          recipientId: student._id,
          type: "inactivity_alert",
          createdAt: { $gte: threeDaysAgo },
        });

        if (!recentAlert) {
          await this.createNotification({
            recipientId: student._id,
            type: "inactivity_alert",
            title: "GitHub Inactivity Alert",
            message: `You have had zero tracked GitHub contributions for ${daysInactive} days. Please push your progress or check your linked repositories.`,
            data: { daysInactive, lastActiveDate: latestContrib?.dateString || "Never" },
            priority: daysInactive > 14 ? "urgent" : "high",
          });

          alertedStudents.push({
            studentId: student._id,
            name: student.name,
            rollNumber: student.rollNumber,
            email: student.email,
            daysInactive,
          });
        }
      }
    }

    logger.info(
      `Inactivity alert scan finished for ${department}: ${alertedStudents.length} alerts generated.`
    );

    return {
      department,
      daysThreshold,
      totalStudentsScanned: students.length,
      alertsGenerated: alertedStudents.length,
      alertedStudents,
    };
  }
}

export const notificationsService = new NotificationsService();
