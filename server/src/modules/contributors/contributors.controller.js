import { contributorsService } from "./contributors.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { ApiError } from "../../utils/ApiError.js";

export const getContributors = asyncHandler(async (req, res) => {
  const result = await contributorsService.getContributors(req.user, req.query);
  return new ApiResponse(200, "Contributors retrieved successfully", result).send(res);
});

export const getFilters = asyncHandler(async (req, res) => {
  const filters = await contributorsService.getFilters();
  return new ApiResponse(200, "Contributor filters retrieved successfully", filters).send(res);
});

export const getContributorById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const contributor = await contributorsService.getContributorById(id);
  if (!contributor) {
    throw new ApiError(404, "Contributor not found");
  }
  return new ApiResponse(200, "Contributor details retrieved successfully", contributor).send(res);
});
