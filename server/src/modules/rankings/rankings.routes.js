import { Router } from "express";
import * as rankingsController from "./rankings.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";

const router = Router();

// Protect all rankings routes with auth
router.use(authMiddleware);

// GET /api/rankings/formula - Scoring weights and formula details
router.get("/formula", rankingsController.getScoringFormula);

// GET /api/rankings - Paginated student cohort rankings and podium
router.get("/", rankingsController.getRankings);

export default router;
