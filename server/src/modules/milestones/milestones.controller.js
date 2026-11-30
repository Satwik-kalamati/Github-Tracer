import { milestoneService } from "./milestones.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

export const getMilestonesByProject = asyncHandler(async (req, res) => {
  const milestones = await milestoneService.getMilestonesByProjectId(
    req.params.projectId,
    req.user
  );
  return new ApiResponse(
    200,
    "Milestones retrieved successfully",
    milestones
  ).send(res);
});

export const createMilestone = asyncHandler(async (req, res) => {
  const milestone = await milestoneService.createMilestone(
    req.body,
    req.user
  );
  return new ApiResponse(
    201,
    "Milestone created successfully",
    milestone
  ).send(res);
});

export const updateMilestone = asyncHandler(async (req, res) => {
  const milestone = await milestoneService.updateMilestone(
    req.params.id,
    req.body,
    req.user
  );
  return new ApiResponse(
    200,
    "Milestone updated successfully",
    milestone
  ).send(res);
});

export const reviewMilestone = asyncHandler(async (req, res) => {
  const milestone = await milestoneService.reviewMilestone(
    req.params.id,
    req.body,
    req.user
  );
  return new ApiResponse(
    200,
    "Milestone reviewed successfully",
    milestone
  ).send(res);
});

export const deleteMilestone = asyncHandler(async (req, res) => {
  const result = await milestoneService.deleteMilestone(
    req.params.id,
    req.user
  );
  return new ApiResponse(200, result.message, null).send(res);
});
