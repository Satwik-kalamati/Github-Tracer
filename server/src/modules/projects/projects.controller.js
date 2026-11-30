import { projectService } from "./projects.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

export const getProjects = asyncHandler(async (req, res) => {
  const { studentId, department, batch, status, search, page, limit } =
    req.query;

  const result = await projectService.getProjects({
    requester: req.user,
    studentId,
    department,
    batch,
    status,
    search,
    page,
    limit,
  });

  return new ApiResponse(
    200,
    "Projects retrieved successfully",
    result
  ).send(res);
});

export const getProjectById = asyncHandler(async (req, res) => {
  const project = await projectService.getProjectById(
    req.params.id,
    req.user
  );
  return new ApiResponse(
    200,
    "Project details retrieved successfully",
    project
  ).send(res);
});

export const createProject = asyncHandler(async (req, res) => {
  const project = await projectService.createProject(req.body, req.user._id);
  return new ApiResponse(
    201,
    "Project registered successfully",
    project
  ).send(res);
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await projectService.updateProject(
    req.params.id,
    req.body,
    req.user
  );
  return new ApiResponse(
    200,
    "Project updated successfully",
    project
  ).send(res);
});

export const deleteProject = asyncHandler(async (req, res) => {
  const result = await projectService.deleteProject(req.params.id, req.user);
  return new ApiResponse(200, result.message, null).send(res);
});
