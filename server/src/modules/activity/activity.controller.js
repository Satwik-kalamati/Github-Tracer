import { activityService } from "./activity.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";

export const getActivityFeed = asyncHandler(async (req, res) => {
  const result = await activityService.getActivityFeed(req.user, req.query);
  return new ApiResponse(200, "Activity feed retrieved successfully", result).send(res);
});

export const getFilters = asyncHandler(async (req, res) => {
  const filters = await activityService.getFilters();
  return new ApiResponse(200, "Activity filters retrieved successfully", filters).send(res);
});
