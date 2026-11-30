import { Router } from "express";
import * as milestoneController from "./milestones.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { authorizeRoles } from "../../middleware/role.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";

const router = Router();

// Protect all milestone endpoints with JWT authentication
router.use(authMiddleware);

// GET /api/milestones/project/:projectId - Get all milestones for a project
router.get("/project/:projectId", milestoneController.getMilestonesByProject);

// POST /api/milestones - Create a milestone
router.post(
  "/",
  validate({
    projectId: { required: true },
    title: { required: true, type: "string" },
    dueDate: { required: true },
  }),
  milestoneController.createMilestone
);

// PATCH /api/milestones/:id - Update milestone status, deadlines, deliverables
router.patch("/:id", milestoneController.updateMilestone);

// POST /api/milestones/:id/review - Faculty / Mentor review with rating
router.post(
  "/:id/review",
  authorizeRoles("faculty", "coordinator", "admin"),
  milestoneController.reviewMilestone
);

// DELETE /api/milestones/:id - Delete milestone
router.delete("/:id", milestoneController.deleteMilestone);

export default router;
