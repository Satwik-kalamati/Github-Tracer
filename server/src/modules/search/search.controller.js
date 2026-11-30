import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { Student } from "../../models/Student.js";
import { Repository } from "../../models/Repository.js";
import { Commit } from "../../models/Commit.js";
import { PullRequest } from "../../models/PullRequest.js";
import { Issue } from "../../models/Issue.js";

/**
 * GET /api/search?q=... - High performance multi-entity quick search for Command Palette (Ctrl+K)
 * Searches across: Students, Repositories, Commits, Pull Requests, Issues
 */
export const quickSearch = asyncHandler(async (req, res) => {
  const query = (req.query.q || req.query.query || "").trim();
  const limit = Math.min(10, Math.max(1, parseInt(req.query.limit, 10) || 5));

  if (!query || query.length < 2) {
    return new ApiResponse(200, "Search query too short", {
      query: "",
      totalMatches: 0,
      students: [],
      repositories: [],
      commits: [],
      pullRequests: [],
      issues: [],
    }).send(res);
  }

  // Safe regex escaping
  const safeRegex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const isStudent = req.user.role === "student";
  const studentId = req.user._id || req.user.id;

  // Student role filter scopes results to their own data
  const studentScope = isStudent ? { $or: [{ studentId }, { student: studentId }] } : {};
  const prIssueScope = isStudent ? { student: studentId } : {};

  // Parse if query is a numeric issue/PR number
  const parsedNumber = parseInt(query.replace(/^#/, ""), 10);
  const numberQuery = !isNaN(parsedNumber) ? { number: parsedNumber } : null;

  const [students, repositories, commits, pullRequests, issues] = await Promise.all([
    // 1. Students (Staff see all students; student can see directory match)
    Student.find({
      $or: [
        { fullName: safeRegex },
        { rollNumber: safeRegex },
        { githubUsername: safeRegex },
        { universityEmail: safeRegex },
      ],
      deletedAt: null,
    })
      .select("fullName rollNumber githubUsername department batch avatarUrl")
      .limit(limit)
      .lean(),

    // 2. Repositories
    Repository.find({
      ...studentScope,
      $or: [{ name: safeRegex }, { fullName: safeRegex }, { description: safeRegex }],
    })
      .select("name fullName htmlUrl primaryLanguage stargazersCount forksCount openIssuesCount")
      .limit(limit)
      .lean(),

    // 3. Commits
    Commit.find({
      ...studentScope,
      $or: [{ message: safeRegex }, { sha: safeRegex }, { authorLogin: safeRegex }],
    })
      .select("sha message authorLogin committedDate url branch")
      .populate("repositoryId", "name fullName")
      .limit(limit)
      .lean(),

    // 4. Pull Requests
    PullRequest.find({
      ...prIssueScope,
      $or: [
        { title: safeRegex },
        { authorLogin: safeRegex },
        ...(numberQuery ? [numberQuery] : []),
      ],
    })
      .select("number title status state merged authorLogin url createdAt")
      .populate("repository", "name fullName")
      .limit(limit)
      .lean(),

    // 5. Issues
    Issue.find({
      ...prIssueScope,
      $or: [
        { title: safeRegex },
        { authorLogin: safeRegex },
        ...(numberQuery ? [numberQuery] : []),
      ],
    })
      .select("number title state authorLogin url labels createdAt")
      .populate("repository", "name fullName")
      .limit(limit)
      .lean(),
  ]);

  const totalMatches =
    students.length +
    repositories.length +
    commits.length +
    pullRequests.length +
    issues.length;

  return new ApiResponse(200, "Search results retrieved successfully", {
    query,
    totalMatches,
    students: students.map((s) => ({
      id: s._id,
      title: s.fullName,
      subtitle: `${s.rollNumber} • @${s.githubUsername} (${s.department})`,
      to: isStudent ? `/student` : `/admin/students?search=${encodeURIComponent(s.rollNumber || s.githubUsername)}`,
      avatarUrl: s.avatarUrl,
      type: "student",
    })),
    repositories: repositories.map((r) => ({
      id: r._id,
      title: r.name,
      subtitle: `${r.fullName} • ${r.primaryLanguage || "Repo"}`,
      to: isStudent ? `/student/repositories` : `/faculty/repositories`,
      type: "repository",
      stars: r.stargazersCount,
    })),
    commits: commits.map((c) => ({
      id: c._id,
      title: c.message?.slice(0, 70) || "Commit",
      subtitle: `${c.sha?.slice(0, 7)} by @${c.authorLogin || "unknown"} in ${c.repositoryId?.name || "repo"}`,
      to: isStudent ? `/student/commits` : `/faculty/commits`,
      type: "commit",
      url: c.url,
    })),
    pullRequests: pullRequests.map((pr) => ({
      id: pr._id,
      title: `#${pr.number} ${pr.title}`,
      subtitle: `@${pr.authorLogin} • ${pr.status || pr.state} in ${pr.repository?.name || "repo"}`,
      to: isStudent ? `/student/pull-requests` : `/faculty/pull-requests`,
      type: "pull_request",
      status: pr.status,
      url: pr.url,
    })),
    issues: issues.map((i) => ({
      id: i._id,
      title: `#${i.number} ${i.title}`,
      subtitle: `@${i.authorLogin} • ${i.state} in ${i.repository?.name || "repo"}`,
      to: isStudent ? `/student/issues` : `/faculty/issues`,
      type: "issue",
      state: i.state,
      url: i.url,
    })),
  }).send(res);
});
