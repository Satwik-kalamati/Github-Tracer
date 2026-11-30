import { Router } from "express";
import * as techController from "./technologies.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";

const router = Router();

// Protect all technology endpoints with JWT authentication
router.use(authMiddleware);

// GET /api/technologies - List cataloged technologies with category & search filters
router.get("/", techController.getTechnologies);

// GET /api/technologies/student/:studentId - Get student's detected skill matrix
router.get("/student/:studentId", techController.getStudentSkills);

// POST /api/technologies/detect/:studentId - Trigger automated technology detection from repositories
router.post("/detect/:studentId", techController.detectTechnologies);

// GET /api/technologies/insights/:studentId - Extensible hook for AI-generated developer profile insights
router.get("/insights/:studentId", techController.getAIInsights);

export default router;
