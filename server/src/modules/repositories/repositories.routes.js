import { Router } from "express";
import * as repoController from "./repositories.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";

const router = Router();

// Protect all repository endpoints with JWT auth
router.use(authMiddleware);

// GET /api/repositories - List repositories with filters and pagination
router.get("/", repoController.getRepositories);

// POST /api/repositories/verify - Verify repository input on GitHub
router.post("/verify", repoController.verifyRepository);

// POST /api/repositories/track - Track a new repository
router.post("/track", repoController.trackRepository);

// POST /api/repositories/sync - Sync student repositories from GitHub
router.post("/sync", repoController.syncRepositories);

// PUT /api/repositories/selection - Toggle repository selection
router.put("/selection", repoController.updateSelection);

// GET /api/repositories/:id - Get specific repository by ID
router.get("/:id", repoController.getRepositoryById);

// GET /api/repositories/:id/details - Comprehensive repository detail dossier
router.get("/:id/details", repoController.getRepositoryDetails);

// POST /api/repositories/:id/sync - Trigger sync for single repository
router.post("/:id/sync", repoController.syncSingleRepository);

// POST /api/repositories/:id/untrack - Untrack repository
router.post("/:id/untrack", repoController.untrackRepository);

// PATCH /api/repositories/:id/tracking - Toggle repository tracking
router.patch(
  "/:id/tracking",
  (req, res, next) => {
    if (req.body.isTracking === undefined && req.body.enabled === undefined) {
      return res.status(400).json({
        success: false,
        message: "Validation failed: 'isTracking' or 'enabled' boolean is required",
      });
    }
    next();
  },
  repoController.updateTracking
);

export default router;
