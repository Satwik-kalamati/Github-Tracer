import { Router } from "express";
import * as issueController from "./issues.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";

const router = Router();

// Protect all issue endpoints with JWT authentication
router.use(authMiddleware);

// GET /api/issues - List issues with filters and pagination
router.get("/", issueController.getIssues);

// GET /api/issues/filters - Distinct filter choices (students, repos, labels)
router.get("/filters", issueController.getIssueFilters);

// GET /api/issues/:id - Single issue details
router.get("/:id", issueController.getIssueById);

export default router;
