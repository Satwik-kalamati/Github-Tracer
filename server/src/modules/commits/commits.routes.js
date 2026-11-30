import { Router } from "express";
import * as commitController from "./commits.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";

const router = Router();

// Protect all commit endpoints with JWT authentication
router.use(authMiddleware);

// GET /api/commits - List commits with filters and pagination
router.get("/", commitController.getCommits);

// GET /api/commits/filters - Get filter choices (students, repos)
router.get("/filters", commitController.getCommitFilters);

// GET /api/commits/:id - Get specific commit by ID
router.get("/:id", commitController.getCommitById);

// POST /api/commits/sync/:repositoryId - Sync commits for repository from GitHub
router.post("/sync/:repositoryId", commitController.syncCommits);

export default router;
