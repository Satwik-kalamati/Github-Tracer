import { Router } from "express";
import * as analyticsController from "./analytics.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { authorizeRoles } from "../../middleware/role.middleware.js";

const router = Router();

// Public landing statistics (no auth required)
router.get("/public/stats", analyticsController.getPublicStats);

// Protect all remaining analytics endpoints with JWT authentication
router.use(authMiddleware);

// GET /api/analytics/overview - Overall personal metrics (commits, repos, streak, languages)
router.get("/overview", analyticsController.getOverview);

// GET /api/analytics/heatmap - Daily contribution heatmap data (supports ?from=&to=)
router.get("/heatmap", analyticsController.getHeatmap);

// GET /api/analytics/languages - Technology and language breakdown with percentages
router.get("/languages", analyticsController.getLanguages);

// GET /api/analytics/activity - Activity commit timeline (supports ?range=week|month|6m)
router.get("/activity", analyticsController.getActivity);

// GET /api/analytics/contributions - Daily and weekly contribution heatmap data
router.get("/contributions", analyticsController.getContributions);

// GET /api/analytics/streaks - Current and longest activity streaks
router.get("/streaks", analyticsController.getStreaks);

// GET /api/analytics/leaderboard - Department and batch student leaderboard
router.get("/leaderboard", analyticsController.getLeaderboard);

// GET /api/analytics/department - Faculty and Coordinator department-level statistics
router.get(
  "/department",
  authorizeRoles("faculty", "coordinator", "admin"),
  analyticsController.getDepartmentStats
);

// Cohort-wide intelligence analytics
router.get("/velocity", analyticsController.getCohortVelocity);
router.get("/cohort-languages", analyticsController.getCohortLanguages);
router.get("/peak-hours", analyticsController.getPeakCodingHours);
router.get("/collaboration", analyticsController.getCollaborationMetrics);
router.get("/department-comparison", analyticsController.getDepartmentComparison);

export default router;
