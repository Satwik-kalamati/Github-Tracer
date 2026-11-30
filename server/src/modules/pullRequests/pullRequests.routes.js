import { Router } from "express";
import * as pullRequestController from "./pullRequests.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";

const router = Router();

// Protect all PR endpoints with JWT authentication
router.use(authMiddleware);

// GET /api/pull-requests - List pull requests with filters and pagination
router.get("/", pullRequestController.getPullRequests);

// GET /api/pull-requests/filters - Distinct metadata for filters dropdown
router.get("/filters", pullRequestController.getPullRequestFilters);

// GET /api/pull-requests/:id - Single PR details
router.get("/:id", pullRequestController.getPullRequestById);

export default router;
