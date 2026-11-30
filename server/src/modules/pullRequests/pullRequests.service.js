import mongoose from "mongoose";
import { PullRequest } from "../../models/PullRequest.js";
import { Repository } from "../../models/Repository.js";
import { Student } from "../../models/Student.js";
import { ApiError } from "../../utils/ApiError.js";

export class PullRequestService {
  /**
   * Retrieves paginated pull requests with multi-faceted filters and cohort KPIs
   */
  async getPullRequests({
    requester,
    status,
    repositoryId,
    studentId,
    search,
    timeRange,
    startDate,
    endDate,
    page = 1,
    limit = 15,
    sort = "createdAt",
    order = "desc",
  }) {
    const query = {};
    const baseScopeQuery = {};

    // 1. Role-based data isolation
    if (requester.role === "student") {
      baseScopeQuery.$or = [
        { student: requester._id },
        { authorLogin: requester.githubUsername ? requester.githubUsername.toLowerCase() : "" },
      ];
      query.$or = baseScopeQuery.$or;
    } else if (studentId && studentId !== "all") {
      if (mongoose.Types.ObjectId.isValid(studentId)) {
        query.student = studentId;
      } else {
        const student = await Student.findOne({
          githubUsername: studentId.toLowerCase(),
        })
          .select("_id")
          .lean();
        if (student) {
          query.student = student._id;
        } else {
          query.authorLogin = studentId.toLowerCase();
        }
      }
    }

    // 2. Status filter ('open', 'merged', 'closed')
    if (status && status !== "all") {
      const s = status.toLowerCase();
      if (s === "merged") {
        query.$and = (query.$and || []).concat([
          { $or: [{ status: "merged" }, { merged: true }, { mergedAt: { $ne: null } }] },
        ]);
      } else if (s === "closed") {
        query.$and = (query.$and || []).concat([
          { state: "closed" },
          { merged: { $ne: true } },
          { mergedAt: null },
        ]);
      } else if (s === "open") {
        query.$and = (query.$and || []).concat([
          { state: "open" },
          { merged: { $ne: true } },
        ]);
      }
    }

    // 3. Repository filter
    if (repositoryId && repositoryId !== "all") {
      if (mongoose.Types.ObjectId.isValid(repositoryId)) {
        query.repository = repositoryId;
      } else {
        const repo = await Repository.findOne({
          $or: [{ fullName: repositoryId }, { name: repositoryId }],
        })
          .select("_id")
          .lean();
        if (repo) {
          query.repository = repo._id;
        }
      }
    }

    // 4. Text and Number Search
    if (search && search.trim()) {
      const term = search.trim();
      const searchConditions = [
        { title: { $regex: term, $options: "i" } },
        { authorLogin: { $regex: term, $options: "i" } },
        { body: { $regex: term, $options: "i" } },
      ];
      if (!isNaN(Number(term))) {
        searchConditions.push({ number: Number(term) });
      }
      query.$and = (query.$and || []).concat([{ $or: searchConditions }]);
    }

    // 5. Time range / date presets
    let calculatedStart = startDate ? new Date(startDate) : null;
    let calculatedEnd = endDate ? new Date(endDate) : null;

    if (timeRange && timeRange !== "all") {
      const now = new Date();
      if (timeRange === "today") {
        calculatedStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (timeRange === "7d") {
        calculatedStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (timeRange === "30d") {
        calculatedStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (timeRange === "3m") {
        calculatedStart = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      } else if (timeRange === "6m") {
        calculatedStart = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
      }
    }

    if (calculatedStart || calculatedEnd) {
      const dateFilter = {};
      if (calculatedStart) dateFilter.$gte = calculatedStart;
      if (calculatedEnd) {
        const end = new Date(calculatedEnd);
        end.setHours(23, 59, 59, 999);
        dateFilter.$lte = end;
      }
      query.createdAt = dateFilter;
    }

    const currentPage = Math.max(1, parseInt(page, 10));
    const perPage = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const skip = (currentPage - 1) * perPage;

    const sortOptions = {};
    const validSortFields = ["createdAt", "updatedAt", "number", "additions", "deletions"];
    const sortField = validSortFields.includes(sort) ? sort : "createdAt";
    sortOptions[sortField] = order === "asc" ? 1 : -1;

    // Fetch PRs and overall KPIs simultaneously
    const [pullRequests, totalCount, totalKpi, openKpi, mergedKpi, closedKpi] = await Promise.all([
      PullRequest.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(perPage)
        .populate("student", "fullName rollNumber githubUsername avatarUrl department")
        .populate("repository", "name fullName htmlUrl primaryLanguage defaultBranch")
        .populate("reviewers.student", "fullName rollNumber githubUsername avatarUrl")
        .lean(),
      PullRequest.countDocuments(query),
      PullRequest.countDocuments(baseScopeQuery),
      PullRequest.countDocuments({
        ...baseScopeQuery,
        state: "open",
        merged: { $ne: true },
      }),
      PullRequest.countDocuments({
        ...baseScopeQuery,
        $or: [{ status: "merged" }, { merged: true }, { mergedAt: { $ne: null } }],
      }),
      PullRequest.countDocuments({
        ...baseScopeQuery,
        state: "closed",
        merged: { $ne: true },
        mergedAt: null,
      }),
    ]);

    const totalPages = Math.ceil(totalCount / perPage) || 1;

    return {
      pullRequests,
      items: pullRequests,
      kpis: {
        total: totalKpi,
        open: openKpi,
        merged: mergedKpi,
        closed: closedKpi,
      },
      total: totalCount,
      totalCount,
      pagination: {
        page: currentPage,
        limit: perPage,
        totalCount,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPrevPage: currentPage > 1,
      },
    };
  }

  /**
   * Retrieves distinct filter choices (students, repositories) for PR filtering
   */
  async getPullRequestFilters(requester) {
    let studentList = [];
    if (requester.role === "student") {
      const me = await Student.findById(requester._id)
        .select("fullName rollNumber githubUsername avatarUrl department")
        .lean();
      if (me) studentList = [me];
    } else {
      studentList = await Student.find({ isDeleted: { $ne: true } })
        .select("fullName rollNumber githubUsername avatarUrl department")
        .sort({ fullName: 1 })
        .lean();
    }

    const repositories = await Repository.find({
      isTracked: { $ne: false },
      isDeleted: { $ne: true },
    })
      .select("name fullName htmlUrl primaryLanguage")
      .sort({ fullName: 1 })
      .lean();

    return {
      students: studentList,
      repositories,
    };
  }

  /**
   * Fetches single PR by ID with ownership enforcement
   */
  async getPullRequestById(id, requester) {
    const pr = await PullRequest.findById(id)
      .populate("student", "fullName rollNumber githubUsername avatarUrl department")
      .populate("repository", "name fullName htmlUrl primaryLanguage defaultBranch")
      .populate("reviewers.student", "fullName rollNumber githubUsername avatarUrl")
      .lean();

    if (!pr) {
      throw new ApiError(404, "Pull request not found.");
    }

    if (requester.role === "student" && pr.student && !pr.student._id.equals(requester._id)) {
      if (pr.authorLogin !== requester.githubUsername) {
        throw new ApiError(403, "You do not have permission to view this pull request.");
      }
    }

    return pr;
  }
}

export const pullRequestService = new PullRequestService();
