import { pullRequestService } from "./pullRequests.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

export const getPullRequests = asyncHandler(async (req, res) => {
  const {
    status,
    repositoryId,
    studentId,
    search,
    timeRange,
    startDate,
    endDate,
    page,
    limit,
    sort,
    order,
  } = req.query;

  const result = await pullRequestService.getPullRequests({
    requester: req.user,
    status,
    repositoryId,
    studentId,
    search,
    timeRange,
    startDate,
    endDate,
    page,
    limit,
    sort,
    order,
  });

  return new ApiResponse(200, "Pull requests retrieved successfully", result).send(
    res
  );
});

export const getPullRequestFilters = asyncHandler(async (req, res) => {
  const filters = await pullRequestService.getPullRequestFilters(req.user);
  return new ApiResponse(
    200,
    "Pull request filters retrieved successfully",
    filters
  ).send(res);
});

export const getPullRequestById = asyncHandler(async (req, res) => {
  const pr = await pullRequestService.getPullRequestById(req.params.id, req.user);
  return new ApiResponse(200, "Pull request retrieved successfully", pr).send(
    res
  );
});
