import { analyticsService } from "./analytics.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

export const getOverview = asyncHandler(async (req, res) => {
  const targetStudentId =
    req.user.role === "student"
      ? req.user._id
      : req.query.studentId || req.user._id;

  const result = await analyticsService.getOverview(targetStudentId);
  return new ApiResponse(
    200,
    "Developer overview metrics retrieved successfully",
    result
  ).send(res);
});

export const getHeatmap = asyncHandler(async (req, res) => {
  const targetStudentId =
    req.user.role === "student"
      ? req.user._id
      : req.query.studentId || req.user._id;

  const { from, to } = req.query;
  const result = await analyticsService.getHeatmap(targetStudentId, from, to);
  return new ApiResponse(
    200,
    "Heatmap activity retrieved successfully",
    result
  ).send(res);
});

export const getLanguages = asyncHandler(async (req, res) => {
  const targetStudentId =
    req.user.role === "student"
      ? req.user._id
      : req.query.studentId || req.user._id;

  const result = await analyticsService.getLanguages(targetStudentId);
  return new ApiResponse(
    200,
    "Language distribution retrieved successfully",
    result
  ).send(res);
});

export const getActivity = asyncHandler(async (req, res) => {
  const targetStudentId =
    req.user.role === "student"
      ? req.user._id
      : req.query.studentId || req.user._id;

  const { range } = req.query;
  const result = await analyticsService.getActivity(targetStudentId, range);
  return new ApiResponse(
    200,
    "Activity timeline retrieved successfully",
    result
  ).send(res);
});

export const getPublicStats = asyncHandler(async (req, res) => {
  const result = await analyticsService.getPublicStats();
  return new ApiResponse(
    200,
    "Campus public statistics retrieved successfully",
    result
  ).send(res);
});

export const getContributions = asyncHandler(async (req, res) => {
  const { studentId, year } = req.query;
  const result = await analyticsService.getContributions(
    req.user,
    studentId,
    year
  );
  return new ApiResponse(
    200,
    "Contribution heatmap data retrieved successfully",
    result
  ).send(res);
});

export const getStreaks = asyncHandler(async (req, res) => {
  const { studentId } = req.query;
  const result = await analyticsService.getStreaks(req.user, studentId);
  return new ApiResponse(
    200,
    "Streak metrics retrieved successfully",
    result
  ).send(res);
});

export const getLeaderboard = asyncHandler(async (req, res) => {
  const { scope, timeframe, department, year, batch, section, page, limit } =
    req.query;
  const result = await analyticsService.getLeaderboard({
    scope: scope || timeframe,
    timeframe,
    department,
    year,
    batch,
    section,
    page,
    limit,
  });
  return new ApiResponse(
    200,
    "Student leaderboard retrieved successfully",
    result
  ).send(res);
});

export const getDepartmentStats = asyncHandler(async (req, res) => {
  const department = req.query.department || req.user.department || "CSE";
  const result = await analyticsService.getDepartmentStats(department);
  return new ApiResponse(
    200,
    "Department analytics retrieved successfully",
    result
  ).send(res);
});

export const getCohortVelocity = asyncHandler(async (req, res) => {
  const result = await analyticsService.getCohortVelocity(req.query);
  return new ApiResponse(200, "Cohort velocity retrieved successfully", result).send(res);
});

export const getCohortLanguages = asyncHandler(async (req, res) => {
  const result = await analyticsService.getCohortLanguages(req.query);
  return new ApiResponse(200, "Cohort languages retrieved successfully", result).send(res);
});

export const getPeakCodingHours = asyncHandler(async (req, res) => {
  const result = await analyticsService.getPeakCodingHours(req.query);
  return new ApiResponse(200, "Peak coding hours retrieved successfully", result).send(res);
});

export const getCollaborationMetrics = asyncHandler(async (req, res) => {
  const result = await analyticsService.getCollaborationMetrics(req.query);
  return new ApiResponse(200, "Collaboration metrics retrieved successfully", result).send(res);
});

export const getDepartmentComparison = asyncHandler(async (req, res) => {
  const result = await analyticsService.getDepartmentComparison();
  return new ApiResponse(200, "Department comparison retrieved successfully", result).send(res);
});
