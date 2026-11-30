import { Router } from "express";
import { quickSearch } from "./search.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";

const router = Router();

// Protect search endpoint with authentication
router.use(authMiddleware);

// GET /api/search?q=... - Command Palette live multi-entity search
router.get("/", quickSearch);

export default router;
