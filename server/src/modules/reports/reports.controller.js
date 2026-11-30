import { reportsService } from "./reports.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

export const getWeeklyReport = asyncHandler(async (req, res) => {
  const { department, batch, weekOffset } = req.query;
  const result = await reportsService.getWeeklyReport({
    department: department || req.user.department || "CSE",
    batch,
    weekOffset: parseInt(weekOffset || 0, 10),
  });
  return new ApiResponse(
    200,
    "Weekly report generated successfully",
    result
  ).send(res);
});

export const getMonthlyReport = asyncHandler(async (req, res) => {
  const { department, month, year } = req.query;
  const result = await reportsService.getMonthlyReport({
    department: department || req.user.department || "CSE",
    month,
    year,
  });
  return new ApiResponse(
    200,
    "Monthly report generated successfully",
    result
  ).send(res);
});

export const getStudentDossier = asyncHandler(async (req, res) => {
  const studentId = req.params.studentId || req.user._id;
  const result = await reportsService.getStudentReport(studentId, req.user);
  return new ApiResponse(
    200,
    "Student performance dossier retrieved successfully",
    result
  ).send(res);
});
