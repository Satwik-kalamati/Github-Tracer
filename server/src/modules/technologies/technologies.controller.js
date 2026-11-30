import { technologiesService } from "./technologies.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

export const getTechnologies = asyncHandler(async (req, res) => {
  const { category, search, page, limit } = req.query;
  const result = await technologiesService.getAllTechnologies({
    category,
    search,
    page,
    limit,
  });
  return new ApiResponse(
    200,
    "Technologies retrieved successfully",
    result
  ).send(res);
});

export const getStudentSkills = asyncHandler(async (req, res) => {
  const studentId = req.params.studentId || req.user._id;
  const result = await technologiesService.getStudentTechnologies(
    studentId,
    req.user
  );
  return new ApiResponse(
    200,
    "Student skills matrix retrieved successfully",
    result
  ).send(res);
});

export const detectTechnologies = asyncHandler(async (req, res) => {
  const studentId = req.params.studentId || req.user._id;
  const result = await technologiesService.detectTechnologies(studentId);
  return new ApiResponse(
    200,
    `Detected ${result.detectedCount} technologies for student`,
    result
  ).send(res);
});

export const getAIInsights = asyncHandler(async (req, res) => {
  const studentId = req.params.studentId || req.user._id;
  const result = await technologiesService.generateAIInsights(
    studentId,
    req.user
  );
  return new ApiResponse(
    200,
    "AI developer insights generated successfully",
    result
  ).send(res);
});
