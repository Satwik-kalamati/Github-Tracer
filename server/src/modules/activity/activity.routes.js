import { Router } from "express";
import * as activityController from "./activity.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";

const router = Router();

// Protect all activity endpoints with auth
router.use(authMiddleware);

// GET /api/activity/filters - Dropdown filters for activity feed
router.get("/filters", activityController.getFilters);

// GET /api/activity - Live unified chronological activity stream
router.get("/", activityController.getActivityFeed);

export default router;
