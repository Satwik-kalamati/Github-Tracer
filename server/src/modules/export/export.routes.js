import { Router } from "express";
import * as exportController from "./export.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";

const router = Router();

// GET /api/export?type=rankings&format=csv|xlsx|json|pdf
router.get("/", authMiddleware, exportController.handleExport);

export default router;
