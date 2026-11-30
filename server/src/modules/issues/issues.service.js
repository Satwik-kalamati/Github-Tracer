import mongoose from "mongoose";
import { Issue } from "../../models/Issue.js";
import { Repository } from "../../models/Repository.js";
import { Student } from "../../models/Student.js";
import { ApiError } from "../../utils/ApiError.js";

export class IssueService {
  /**
   * Retrieves paginated issues with multi-criteria filters, search, and cohort KPIs
   */
  async getIssues({
    requester,
    state,
    repositoryId,
    studentId,
    label,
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

    // 2. State filter ('open', 'closed')
    if (state && state !== "all") {
      query.state = state.toLowerCase();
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

    // 4. Label filter
    if (label && label !== "all") {
      query.labels = label;
    }

    // 5. Search by title, author, description, or issue #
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

    // 6. Time range / date presets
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
    const validSortFields = ["createdAt", "updatedAt", "number", "commentsCount"];
    const sortField = validSortFields.includes(sort) ? sort : "createdAt";
    sortOptions[sortField] = order === "asc" ? 1 : -1;

    // Concurrently fetch matching issues and KPI counts
    const [issues, totalCount, totalKpi, openKpi, closedKpi] = await Promise.all([
      Issue.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(perPage)
        .populate("student", "fullName rollNumber githubUsername avatarUrl department")
        .populate("repository", "name fullName htmlUrl primaryLanguage defaultBranch")
        .lean(),
      Issue.countDocuments(query),
      Issue.countDocuments(baseScopeQuery),
      Issue.countDocuments({ ...baseScopeQuery, state: "open" }),
      Issue.countDocuments({ ...baseScopeQuery, state: "closed" }),
    ]);

    const totalPages = Math.ceil(totalCount / perPage) || 1;

    return {
      issues,
      items: issues,
      kpis: {
        total: totalKpi,
        open: openKpi,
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
   * Retrieves distinct filter choices (students, repositories, labels)
   */
  async getIssueFilters(requester) {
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

    const [repositories, distinctLabels] = await Promise.all([
      Repository.find({
        isTracked: { $ne: false },
        isDeleted: { $ne: true },
      })
        .select("name fullName htmlUrl primaryLanguage")
        .sort({ fullName: 1 })
        .lean(),
      Issue.distinct("labels"),
    ]);

    return {
      students: studentList,
      repositories,
      labels: (distinctLabels || []).filter(Boolean),
    };
  }

  /**
   * Fetches single issue by ID with ownership validation
   */
  async getIssueById(id, requester) {
    const issue = await Issue.findById(id)
      .populate("student", "fullName rollNumber githubUsername avatarUrl department")
      .populate("repository", "name fullName htmlUrl primaryLanguage defaultBranch")
      .lean();

    if (!issue) {
      throw new ApiError(404, "Issue not found.");
    }

    if (requester.role === "student" && issue.student && !issue.student._id.equals(requester._id)) {
      if (issue.authorLogin !== requester.githubUsername) {
        throw new ApiError(403, "You do not have permission to view this issue.");
      }
    }

    return issue;
  }
}

export const issueService = new IssueService();
