import { commitService } from "./commits.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

export const getCommits = asyncHandler(async (req, res) => {
  const {
    studentId,
    repositoryId,
    startDate,
    endDate,
    timeRange,
    search,
    branch,
    page,
    limit,
    sort,
    order,
  } = req.query;

  const result = await commitService.getCommits({
    requester: req.user,
    targetStudentId: studentId,
    repositoryId,
    startDate,
    endDate,
    timeRange,
    search,
    branch,
    page,
    limit,
    sort,
    order,
  });

  return new ApiResponse(200, "Commits retrieved successfully", result).send(
    res
  );
});

export const getCommitFilters = asyncHandler(async (req, res) => {
  const filters = await commitService.getCommitFilters(req.user);
  return new ApiResponse(200, "Commit filters retrieved successfully", filters).send(
    res
  );
});

export const getCommitById = asyncHandler(async (req, res) => {
  const commit = await commitService.getCommitById(req.params.id, req.user);
  return new ApiResponse(200, "Commit retrieved successfully", commit).send(res);
});

export const syncCommits = asyncHandler(async (req, res) => {
  const result = await commitService.syncCommitsForRepository(
    req.params.repositoryId,
    req.user,
    req.body
  );
  return new ApiResponse(
    200,
    `Successfully synced ${result.syncedCount} commits for ${result.repositoryName}`,
    result
  ).send(res);
});
