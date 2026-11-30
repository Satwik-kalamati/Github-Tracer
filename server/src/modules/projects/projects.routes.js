import { Router } from "express";
import * as projectController from "./projects.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";

const router = Router();

// Protect all project endpoints with JWT authentication
router.use(authMiddleware);

// GET /api/projects - List projects with filters & pagination
router.get("/", projectController.getProjects);

// POST /api/projects - Register a project
router.post(
  "/",
  validate({ title: { required: true, type: "string" } }),
  projectController.createProject
);

// GET /api/projects/:id - Get project detail & milestones
router.get("/:id", projectController.getProjectById);

// PATCH /api/projects/:id - Update project
router.patch("/:id", projectController.updateProject);

// DELETE /api/projects/:id - Delete project
router.delete("/:id", projectController.deleteProject);

export default router;
