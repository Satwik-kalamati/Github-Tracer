import { rankingsService } from "./rankings.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

export const getRankings = asyncHandler(async (req, res) => {
  const result = await rankingsService.getRankings(req.user, req.query);
  return new ApiResponse(200, "Student rankings retrieved successfully", result).send(res);
});

export const getScoringFormula = asyncHandler(async (req, res) => {
  const result = await rankingsService.getScoringFormula();
  return new ApiResponse(200, "Scoring formula retrieved successfully", result).send(res);
});
