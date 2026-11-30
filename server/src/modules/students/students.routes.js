import { Router } from "express";
import { studentsController } from "./students.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import {
  authorizeRoles,
  enforceSelfOrPrivileged,
} from "../../middleware/role.middleware.js";

const router = Router();

// All student directory routes require authentication
router.use(authMiddleware);

// Directory list with pagination & search (Staff only - students see only their own data)
router.get(
  "/",
  authorizeRoles("admin", "faculty", "coordinator"),
  studentsController.getStudents
);

// Privacy Data Passport: Current student's telemetry & visibility report
router.get("/passport", studentsController.getDataPassport);

// Export Data: Full JSON dump of student's commits, repositories, and contributions
router.get("/export-data", studentsController.exportData);

// Delete Data: Purge student telemetry data with audit log
router.delete("/delete-data", studentsController.deleteData);

// Specific student profile lookup with audit logging for faculty/coordinators
router.get(
  "/:id/profile",
  enforceSelfOrPrivileged("id"),
  studentsController.getStudentProfile
);

// Specific student profile lookup (Owner student or staff)
router.get(
  "/:id",
  enforceSelfOrPrivileged("id"),
  studentsController.getStudentById
);

// Update profile: Student can only edit own profile; faculty/coordinators/admin can edit any
router.patch(
  "/:id",
  enforceSelfOrPrivileged("id"),
  studentsController.updateStudent
);

// Comprehensive developer activity & metrics: Student can view own; faculty/admin can view any
router.get(
  "/:id/activity",
  enforceSelfOrPrivileged("id"),
  studentsController.getStudentActivity
);

// Deactivate student: Admin and faculty only
router.delete(
  "/:id",
  authorizeRoles("admin", "faculty"),
  studentsController.deleteStudent
);

export default router;
