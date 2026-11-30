import { Router } from "express";
import * as syncController from "./sync.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { authorizeRoles } from "../../middleware/role.middleware.js";

const router = Router();

// Protect all sync endpoints
router.use(authMiddleware);

// GET /api/sync/latest - Latest system-wide sync run
router.get("/latest", syncController.getLatestSync);

// GET /api/sync/runs - Paginated sync run history
router.get("/runs", syncController.getSyncRuns);

// GET /api/sync/status/:studentId - Specific student sync status
router.get("/status/:studentId", syncController.getSyncStatus);
router.get("/status", syncController.getSyncStatus);

// POST /api/sync/student/:id - Trigger manual sync for a student
router.post("/student/:id", syncController.syncStudent);

// POST /api/sync/repository/:id - Trigger manual sync for a repository (Staff only)
router.post(
  "/repository/:id",
  authorizeRoles("admin", "faculty"),
  syncController.syncRepository
);

// POST /api/sync/cohort - Trigger cohort sync (Staff only)
router.post(
  "/cohort",
  authorizeRoles("admin", "faculty"),
  syncController.syncCohort
);

export default router;
