import { Router } from "express";
import * as reportsController from "./reports.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { authorizeRoles } from "../../middleware/role.middleware.js";

const router = Router();

// Protect all reports endpoints with JWT authentication
router.use(authMiddleware);

// GET /api/reports/weekly - Faculty & coordinator weekly department report
router.get(
  "/weekly",
  authorizeRoles("faculty", "coordinator", "admin"),
  reportsController.getWeeklyReport
);

// GET /api/reports/monthly - Monthly department performance and delivery report
router.get(
  "/monthly",
  authorizeRoles("faculty", "coordinator", "admin"),
  reportsController.getMonthlyReport
);

// GET /api/reports/student/:studentId - Individual student comprehensive dossier
router.get(
  "/student/:studentId",
  reportsController.getStudentDossier
);

export default router;
