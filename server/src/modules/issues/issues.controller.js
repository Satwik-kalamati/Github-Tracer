import { issueService } from "./issues.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

export const getIssues = asyncHandler(async (req, res) => {
  const {
    state,
    repositoryId,
    studentId,
    label,
    search,
    timeRange,
    startDate,
    endDate,
    page,
    limit,
    sort,
    order,
  } = req.query;

  const result = await issueService.getIssues({
    requester: req.user,
    state,
    repositoryId,
    studentId,
    label,
    search,
    timeRange,
    startDate,
    endDate,
    page,
    limit,
    sort,
    order,
  });

  return new ApiResponse(200, "Issues retrieved successfully", result).send(
    res
  );
});

export const getIssueFilters = asyncHandler(async (req, res) => {
  const filters = await issueService.getIssueFilters(req.user);
  return new ApiResponse(
    200,
    "Issue filters retrieved successfully",
    filters
  ).send(res);
});

export const getIssueById = asyncHandler(async (req, res) => {
  const issue = await issueService.getIssueById(req.params.id, req.user);
  return new ApiResponse(200, "Issue retrieved successfully", issue).send(
    res
  );
});
