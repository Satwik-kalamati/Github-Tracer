import { Router } from "express";
import * as contributorsController from "./contributors.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";

const router = Router();

// Protect all contributors routes with auth
router.use(authMiddleware);

// GET /api/contributors/filters - Dropdown options for filtering
router.get("/filters", contributorsController.getFilters);

// GET /api/contributors/:id - Single contributor deep-dive
router.get("/:id", contributorsController.getContributorById);

// GET /api/contributors - Paginated and filtered contributors list
router.get("/", contributorsController.getContributors);

export default router;
