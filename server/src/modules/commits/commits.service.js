import mongoose from "mongoose";
import { Commit } from "../../models/Commit.js";
import { Repository } from "../../models/Repository.js";
import { Student } from "../../models/Student.js";
import { GithubAccount } from "../../models/GithubAccount.js";
import { GitHubClient } from "../github/github.client.js";
import { ApiError } from "../../utils/ApiError.js";
import { logger } from "../../utils/logger.js";

export class CommitService {
  /**
   * Retrieves paginated commits with filters and role-based student isolation
   */
  async getCommits({
    requester,
    targetStudentId,
    repositoryId,
    startDate,
    endDate,
    timeRange,
    search,
    branch,
    page = 1,
    limit = 20,
    sort = "committedDate",
    order = "desc",
  }) {
    const query = {};

    // Enforce student data isolation
    if (requester.role === "student") {
      query.studentId = requester._id;
    } else if (targetStudentId && targetStudentId !== "all") {
      if (mongoose.Types.ObjectId.isValid(targetStudentId)) {
        query.studentId = targetStudentId;
      } else {
        const student = await Student.findOne({
          githubUsername: targetStudentId.toLowerCase(),
        })
          .select("_id")
          .lean();
        if (student) {
          query.studentId = student._id;
        } else {
          query.authorLogin = targetStudentId;
        }
      }
    }

    if (repositoryId && repositoryId !== "all") {
      if (mongoose.Types.ObjectId.isValid(repositoryId)) {
        query.repositoryId = repositoryId;
      } else {
        const repo = await Repository.findOne({
          $or: [{ fullName: repositoryId }, { name: repositoryId }],
        })
          .select("_id")
          .lean();
        if (repo) {
          query.repositoryId = repo._id;
        } else {
          query.repositoryName = repositoryId;
        }
      }
    }

    if (branch && branch !== "all") {
      query.branch = branch;
    }

    if (search && search.trim()) {
      const s = search.trim();
      query.$or = [
        { message: { $regex: s, $options: "i" } },
        { sha: { $regex: s, $options: "i" } },
        { authorLogin: { $regex: s, $options: "i" } },
        { authorName: { $regex: s, $options: "i" } },
      ];
    }

    // Time range / date presets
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
      query.committedDate = {};
      if (calculatedStart) {
        query.committedDate.$gte = calculatedStart;
      }
      if (calculatedEnd) {
        const end = new Date(calculatedEnd);
        end.setHours(23, 59, 59, 999);
        query.committedDate.$lte = end;
      }
    }

    const currentPage = Math.max(1, parseInt(page, 10));
    const perPage = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const skip = (currentPage - 1) * perPage;

    const sortOptions = {};
    const validSortFields = ["committedDate", "createdAt", "sha", "additions", "deletions"];
    const sortField = validSortFields.includes(sort) ? sort : "committedDate";
    sortOptions[sortField] = order === "asc" ? 1 : -1;

    const [commits, totalCount] = await Promise.all([
      Commit.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(perPage)
        .populate("studentId", "fullName rollNumber githubUsername avatarUrl department")
        .populate("repositoryId", "name fullName htmlUrl primaryLanguage defaultBranch")
        .lean(),
      Commit.countDocuments(query),
    ]);

    const totalPages = Math.ceil(totalCount / perPage) || 1;

    return {
      commits,
      items: commits,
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
   * Returns distinct filter choices (students, repositories) for commits UI
   */
  async getCommitFilters(requester) {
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

    const repositories = await Repository.find({ isTracked: { $ne: false }, isDeleted: { $ne: true } })
      .select("name fullName htmlUrl primaryLanguage")
      .sort({ fullName: 1 })
      .lean();

    return {
      students: studentList,
      repositories,
    };
  }

  /**
   * Fetches single commit by ID with ownership verification
   */
  async getCommitById(commitId, requester) {
    const commit = await Commit.findById(commitId).populate(
      "repositoryId",
      "name fullName htmlUrl primaryLanguage"
    );
    if (!commit) {
      throw new ApiError(404, "Commit not found.");
    }

    if (
      requester.role === "student" &&
      !commit.studentId.equals(requester._id)
    ) {
      throw new ApiError(
        403,
        "Access forbidden: You can only view your own commits."
      );
    }

    return commit;
  }

  /**
   * Synchronizes commits from GitHub for a specific repository
   */
  async syncCommitsForRepository(repositoryId, requester, options = {}) {
    const repository = await Repository.findById(repositoryId);
    if (!repository) {
      throw new ApiError(404, "Repository not found.");
    }

    if (
      requester.role === "student" &&
      !repository.studentId.equals(requester._id)
    ) {
      throw new ApiError(
        403,
        "Access forbidden: You can only sync your own repositories."
      );
    }

    const githubAccount = await GithubAccount.findById(
      repository.githubAccountId
    ).select("+accessToken");

    if (!githubAccount) {
      throw new ApiError(400, "Connected GitHub account not found for this repository.");
    }

    const accessToken = githubAccount.getDecryptedToken();
    if (!accessToken) {
      throw new ApiError(500, "Failed to decrypt GitHub access token.");
    }

    let rawCommits = [];
    if (options.mockCommits) {
      rawCommits = options.mockCommits;
    } else {
      rawCommits = await GitHubClient.listRepositoryCommits(
        accessToken,
        repository.owner.login,
        repository.name,
        {
          since: options.since || repository.lastSyncedAt?.toISOString(),
          sha: repository.defaultBranch,
        }
      );
    }

    const savedCommits = [];
    for (const c of rawCommits) {
      const commitDate = c.commit?.author?.date
        ? new Date(c.commit.author.date)
        : new Date();

      const commitDoc = {
        repositoryId: repository._id,
        studentId: repository.studentId,
        githubAccountId: repository.githubAccountId,
        sha: c.sha,
        message: c.commit?.message || "No commit message",
        author: {
          name: c.commit?.author?.name || c.author?.login || "",
          email: c.commit?.author?.email || "",
          date: commitDate,
          username: c.author?.login || "",
          avatarUrl: c.author?.avatar_url || "",
        },
        committer: {
          name: c.commit?.committer?.name || "",
          email: c.commit?.committer?.email || "",
          date: c.commit?.committer?.date
            ? new Date(c.commit.committer.date)
            : commitDate,
        },
        committedDate: commitDate,
        url: c.html_url || `${repository.htmlUrl}/commit/${c.sha}`,
        stats: {
          additions: c.stats?.additions || 0,
          deletions: c.stats?.deletions || 0,
          total: c.stats?.total || 0,
        },
        filesChanged: c.files ? c.files.length : 0,
        branch: options.branch || repository.defaultBranch || "main",
        verified: Boolean(c.commit?.verification?.verified),
      };

      const saved = await Commit.findOneAndUpdate(
        { repositoryId: repository._id, sha: c.sha },
        { $set: commitDoc },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      savedCommits.push(saved);
    }

    repository.lastSyncedAt = new Date();
    await repository.save();

    logger.info(
      `Synced ${savedCommits.length} commits for repository ${repository.fullName}`
    );

    return {
      syncedCount: savedCommits.length,
      repositoryId: repository._id,
      repositoryName: repository.fullName,
      commits: savedCommits,
    };
  }
}

export const commitService = new CommitService();
