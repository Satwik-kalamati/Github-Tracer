import { repositoryService } from "./repositories.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { dispatchRepositorySync } from "../../queues/github.queue.js";

export const getRepositories = asyncHandler(async (req, res) => {
  const {
    page,
    limit,
    search,
    language,
    isFork,
    isTracking,
    sort,
    order,
    studentId,
  } = req.query;

  const result = await repositoryService.getRepositories({
    requester: req.user,
    targetStudentId: studentId,
    page,
    limit,
    search,
    language,
    isFork,
    isTracking,
    sort,
    order,
  });

  return new ApiResponse(
    200,
    "Repositories retrieved successfully",
    result
  ).send(res);
});

export const getRepositoryById = asyncHandler(async (req, res) => {
  const repository = await repositoryService.getRepositoryById(
    req.params.id,
    req.user
  );
  return new ApiResponse(
    200,
    "Repository retrieved successfully",
    repository
  ).send(res);
});

export const getRepositoryDetails = asyncHandler(async (req, res) => {
  const details = await repositoryService.getRepositoryDetails(
    req.params.id,
    req.user
  );
  return new ApiResponse(
    200,
    "Repository details retrieved successfully",
    details
  ).send(res);
});

export const verifyRepository = asyncHandler(async (req, res) => {
  const { repoInput } = req.body;
  const preview = await repositoryService.verifyRepositoryInput(repoInput);
  return new ApiResponse(
    200,
    "Repository verified successfully on GitHub",
    preview
  ).send(res);
});

export const trackRepository = asyncHandler(async (req, res) => {
  const { repoInput, courseRef, studentId } = req.body;
  const repo = await repositoryService.trackNewRepository({
    repoInput,
    courseRef,
    studentId,
    requester: req.user,
  });
  return new ApiResponse(
    201,
    `Repository '${repo.fullName}' is now actively tracked`,
    repo
  ).send(res);
});

export const untrackRepository = asyncHandler(async (req, res) => {
  const repo = await repositoryService.untrackRepository(
    req.params.id,
    req.user
  );
  return new ApiResponse(
    200,
    `Repository '${repo.fullName}' has been untracked`,
    repo
  ).send(res);
});

export const syncRepositories = asyncHandler(async (req, res) => {
  const targetStudentId =
    req.user.role === "student" ? req.user._id : req.body.studentId || req.user._id;

  const result = await repositoryService.syncRepositories(
    targetStudentId,
    req.body
  );
  return new ApiResponse(
    200,
    `Successfully synced ${result.syncedCount} repositories from GitHub`,
    result
  ).send(res);
});

export const syncSingleRepository = asyncHandler(async (req, res) => {
  const repo = await repositoryService.getRepositoryById(req.params.id, req.user);
  dispatchRepositorySync(repo._id).catch(() => {});
  return new ApiResponse(
    200,
    `Sync job queued for repository '${repo.fullName}'`,
    { repoId: repo._id }
  ).send(res);
});

export const updateTracking = asyncHandler(async (req, res) => {
  const isTracking =
    req.body.enabled !== undefined
      ? Boolean(req.body.enabled)
      : Boolean(req.body.isTracking);

  const repository = await repositoryService.updateTracking(
    req.params.id,
    isTracking,
    req.user
  );

  if (isTracking) {
    dispatchRepositorySync(repository._id).catch(() => {});
  }

  return new ApiResponse(
    200,
    `Repository tracking ${isTracking ? "enabled" : "disabled"}`,
    repository
  ).send(res);
});

export const updateSelection = asyncHandler(async (req, res) => {
  const { id, selected } = req.body;
  const isTracking = Boolean(selected);
  const repository = await repositoryService.updateTracking(
    id,
    isTracking,
    req.user
  );

  if (isTracking) {
    dispatchRepositorySync(repository._id).catch(() => {});
  }

  return new ApiResponse(
    200,
    `Repository selection updated`,
    repository
  ).send(res);
});
