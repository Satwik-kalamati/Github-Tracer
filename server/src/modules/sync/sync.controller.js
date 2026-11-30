import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import { Student } from "../../models/Student.js";
import { Repository } from "../../models/Repository.js";
import { SyncRun } from "../../models/SyncRun.js";
import {
  dispatchStudentSync,
  dispatchRepositorySync,
  dispatchCohortSync,
} from "../../queues/github.queue.js";

/**
 * POST /api/sync/student/:id - Triggers on-demand synchronization for a specific student
 */
export const syncStudent = asyncHandler(async (req, res) => {
  const targetId = req.params.id;

  // Authorization: students can only sync their own profile; staff can sync any student
  if (req.user.role === "student" && String(req.user._id) !== String(targetId)) {
    throw new ApiError(403, "You can only trigger synchronization for your own profile");
  }

  const student = await Student.findById(targetId);
  if (!student) {
    throw new ApiError(404, "Student record not found");
  }

  const result = await dispatchStudentSync(targetId, { mode: "manual" });

  return new ApiResponse(
    200,
    `Synchronization dispatched for student ${student.fullName} (@${student.githubUsername})`,
    {
      studentId: targetId,
      ...result,
    }
  ).send(res);
});

/**
 * POST /api/sync/repository/:id - Triggers synchronization for a specific repository
 */
export const syncRepository = asyncHandler(async (req, res) => {
  const repoId = req.params.id;
  const repo = await Repository.findById(repoId);
  if (!repo) {
    throw new ApiError(404, "Repository not found");
  }

  const result = await dispatchRepositorySync(repoId, { mode: "manual" });

  return new ApiResponse(
    200,
    `Synchronization dispatched for repository ${repo.fullName}`,
    {
      repositoryId: repoId,
      ...result,
    }
  ).send(res);
});

/**
 * POST /api/sync/cohort - Triggers bulk synchronization for a department / batch cohort (Staff only)
 */
export const syncCohort = asyncHandler(async (req, res) => {
  const { department, batch } = req.body;
  const result = await dispatchCohortSync({ department, batch });

  return new ApiResponse(
    200,
    `Cohort synchronization initiated for department=${department || "all"}, batch=${batch || "all"}`,
    result
  ).send(res);
});

/**
 * GET /api/sync/status/:studentId - Retrieves current sync status and latest telemetry for a student
 */
export const getSyncStatus = asyncHandler(async (req, res) => {
  const targetId = req.params.studentId || req.user._id;

  const [student, latestRun] = await Promise.all([
    Student.findById(targetId).select("syncStatus lastSyncedAt lastSyncTriggeredAt fullName githubUsername").lean(),
    SyncRun.findOne({ student: targetId }).sort({ startedAt: -1 }).lean(),
  ]);

  if (!student) {
    throw new ApiError(404, "Student not found");
  }

  return new ApiResponse(200, "Student synchronization status retrieved", {
    studentId: targetId,
    fullName: student.fullName,
    githubUsername: student.githubUsername,
    syncStatus: student.syncStatus || "idle",
    lastSyncedAt: student.lastSyncedAt || null,
    lastSyncTriggeredAt: student.lastSyncTriggeredAt || null,
    latestRun: latestRun || null,
  }).send(res);
});

/**
 * GET /api/sync/latest - Retrieves latest synchronization across the entire system
 */
export const getLatestSync = asyncHandler(async (req, res) => {
  const latestRun = await SyncRun.findOne()
    .sort({ startedAt: -1 })
    .populate("student", "fullName rollNumber githubUsername department")
    .populate("repository", "name fullName")
    .lean();

  return new ApiResponse(
    200,
    "Latest sync run retrieved successfully",
    latestRun || null
  ).send(res);
});

/**
 * GET /api/sync/runs - Retrieves recent paginated list of sync runs
 */
export const getSyncRuns = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;

  const query = {};
  if (req.query.status) query.status = req.query.status;
  if (req.query.type) query.type = req.query.type;
  if (req.query.studentId) query.student = req.query.studentId;

  const [total, runs] = await Promise.all([
    SyncRun.countDocuments(query),
    SyncRun.find(query)
      .sort({ startedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("student", "fullName rollNumber githubUsername department")
      .populate("repository", "name fullName")
      .lean(),
  ]);

  return new ApiResponse(200, "Sync history retrieved successfully", {
    runs,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  }).send(res);
});
