import mongoose from "mongoose";
import { ActivityEvent } from "../../models/ActivityEvent.js";
import { Commit } from "../../models/Commit.js";
import { PullRequest } from "../../models/PullRequest.js";
import { Issue } from "../../models/Issue.js";
import { Review } from "../../models/Review.js";
import { Student } from "../../models/Student.js";
import { Repository } from "../../models/Repository.js";

export class ActivityService {
  /**
   * Retrieves live unified chronological activity feed across all tracked students and repos
   */
  async getActivityFeed(requester, filters = {}) {
    const {
      type = "all",
      studentId,
      repositoryId,
      timeRange = "all",
      search,
      page = 1,
      limit = 20,
    } = filters;

    // Time filter boundary
    let timeBoundary = null;
    const now = new Date();
    if (timeRange === "today") {
      timeBoundary = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (timeRange === "7d") {
      timeBoundary = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (timeRange === "30d") {
      timeBoundary = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (timeRange === "3m" || timeRange === "semester") {
      timeBoundary = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    }

    // Role-based student isolation: if requester is a student, we can isolate or allow viewing
    let activeStudentId = studentId && studentId !== "all" ? studentId : null;
    if (requester && requester.role === "student" && filters.isolated === "true") {
      activeStudentId = requester._id;
    }

    // First check existing ActivityEvent records
    const eventQuery = {};
    if (type && type !== "all") {
      eventQuery.type = type;
    }
    if (activeStudentId) {
      eventQuery.student = activeStudentId;
    }
    if (repositoryId && repositoryId !== "all") {
      eventQuery.repository = repositoryId;
    }
    if (timeBoundary) {
      eventQuery.occurredAt = { $gte: timeBoundary };
    }

    let explicitEvents = await ActivityEvent.find(eventQuery)
      .sort({ occurredAt: -1 })
      .limit(200)
      .populate("student", "fullName name githubUsername avatarUrl avatar rollNumber department batch")
      .populate("repository", "name fullName htmlUrl primaryLanguage")
      .lean();

    // If explicit ActivityEvent records are fewer than 50, synthesize live from Commit, PR, and Issue
    let synthesizedEvents = [];

    const commitQuery = {};
    const prQuery = {};
    const issueQuery = {};

    if (activeStudentId) {
      commitQuery.studentId = activeStudentId;
      prQuery.student = activeStudentId;
      issueQuery.student = activeStudentId;
    }
    if (repositoryId && repositoryId !== "all") {
      commitQuery.$or = [{ repositoryId }, { repository: repositoryId }];
      prQuery.repository = repositoryId;
      issueQuery.repository = repositoryId;
    }
    if (timeBoundary) {
      commitQuery.committedDate = { $gte: timeBoundary };
      prQuery.createdAt = { $gte: timeBoundary };
      issueQuery.createdAt = { $gte: timeBoundary };
    }

    const fetchCommits = type === "all" || type === "commit";
    const fetchPrs = type === "all" || type === "pull_request" || type === "pr";
    const fetchIssues = type === "all" || type === "issue";

    const [commits, prs, issues] = await Promise.all([
      fetchCommits
        ? Commit.find(commitQuery)
            .sort({ committedDate: -1 })
            .limit(100)
            .populate("studentId", "fullName name githubUsername avatarUrl avatar rollNumber department batch")
            .populate("repositoryId", "name fullName htmlUrl primaryLanguage")
            .lean()
        : [],
      fetchPrs
        ? PullRequest.find(prQuery)
            .sort({ createdAt: -1 })
            .limit(100)
            .populate("student", "fullName name githubUsername avatarUrl avatar rollNumber department batch")
            .populate("repository", "name fullName htmlUrl primaryLanguage")
            .lean()
        : [],
      fetchIssues
        ? Issue.find(issueQuery)
            .sort({ createdAt: -1 })
            .limit(100)
            .populate("student", "fullName name githubUsername avatarUrl avatar rollNumber department batch")
            .populate("repository", "name fullName htmlUrl primaryLanguage")
            .lean()
        : [],
    ]);

    // Format synthesized commits
    commits.forEach((c) => {
      synthesizedEvents.push({
        _id: `synth_commit_${c._id}`,
        type: "commit",
        student: c.studentId,
        repository: c.repositoryId,
        refId: c.sha ? c.sha.substring(0, 7) : "",
        title: c.message ? c.message.split("\n")[0] : "Code commit pushed",
        description: `Pushed commit to ${c.branch || "main"}`,
        url: c.url || (c.repositoryId?.htmlUrl ? `${c.repositoryId.htmlUrl}/commit/${c.sha}` : ""),
        occurredAt: c.committedDate || c.createdAt || new Date(),
        metadata: {
          sha: c.sha,
          shortSha: c.sha ? c.sha.substring(0, 7) : "",
          branch: c.branch || "main",
          additions: c.additions || 0,
          deletions: c.deletions || 0,
          authorLogin: c.authorLogin || c.author?.login || "",
        },
      });
    });

    // Format synthesized PRs
    prs.forEach((p) => {
      const isMerged = p.state === "merged" || p.status === "merged" || p.merged;
      const isClosed = p.state === "closed" && !isMerged;
      const actionText = isMerged ? "Merged pull request" : isClosed ? "Closed pull request" : "Opened pull request";

      synthesizedEvents.push({
        _id: `synth_pr_${p._id}`,
        type: "pull_request",
        student: p.student,
        repository: p.repository,
        refId: `#${p.number}`,
        title: p.title || `Pull Request #${p.number}`,
        description: actionText,
        url: p.url || (p.repository?.htmlUrl ? `${p.repository.htmlUrl}/pull/${p.number}` : ""),
        occurredAt: p.mergedAt || p.closedAt || p.createdAt || new Date(),
        metadata: {
          number: p.number,
          state: isMerged ? "merged" : p.state,
          merged: isMerged,
          headBranch: p.headBranch,
          baseBranch: p.baseBranch,
          additions: p.additions,
          deletions: p.deletions,
          authorLogin: p.authorLogin,
        },
      });
    });

    // Format synthesized Issues
    issues.forEach((i) => {
      const isClosed = i.state === "closed";
      const actionText = isClosed ? "Closed issue" : "Opened issue";

      synthesizedEvents.push({
        _id: `synth_issue_${i._id}`,
        type: "issue",
        student: i.student,
        repository: i.repository,
        refId: `#${i.number}`,
        title: i.title || `Issue #${i.number}`,
        description: actionText,
        url: i.url || (i.repository?.htmlUrl ? `${i.repository.htmlUrl}/issues/${i.number}` : ""),
        occurredAt: i.closedAt || i.createdAt || new Date(),
        metadata: {
          number: i.number,
          state: i.state,
          labels: i.labels || [],
          commentsCount: i.commentsCount || 0,
          authorLogin: i.authorLogin,
        },
      });
    });

    // Combine explicit and synthesized, deduplicating by refId + type
    const seenMap = new Set();
    const combined = [];

    for (const e of [...explicitEvents, ...synthesizedEvents]) {
      const key = `${e.type}_${e.refId || e._id}`;
      if (!seenMap.has(key)) {
        seenMap.add(key);
        combined.push(e);
      }
    }

    // Sort descending by occurrence date
    combined.sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt));

    // Search filter if text query is given
    let filteredList = combined;
    if (search && search.trim()) {
      const s = search.trim().toLowerCase();
      filteredList = combined.filter((e) => {
        const studentName = (e.student?.fullName || e.student?.name || "").toLowerCase();
        const studentHandle = (e.student?.githubUsername || e.metadata?.authorLogin || "").toLowerCase();
        const repoName = (e.repository?.name || e.repository?.fullName || "").toLowerCase();
        const title = (e.title || "").toLowerCase();
        const ref = (e.refId || "").toLowerCase();
        return (
          studentName.includes(s) ||
          studentHandle.includes(s) ||
          repoName.includes(s) ||
          title.includes(s) ||
          ref.includes(s)
        );
      });
    }

    // Event KPI counts
    const kpis = {
      totalEvents: filteredList.length,
      commitEvents: filteredList.filter((e) => e.type === "commit").length,
      prEvents: filteredList.filter((e) => e.type === "pull_request").length,
      issueEvents: filteredList.filter((e) => e.type === "issue").length,
      reviewEvents: filteredList.filter((e) => e.type === "review").length,
    };

    // Pagination
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const totalCount = filteredList.length;
    const totalPages = Math.ceil(totalCount / limitNum) || 1;
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedEvents = filteredList.slice(startIndex, startIndex + limitNum);

    return {
      events: paginatedEvents,
      items: paginatedEvents,
      kpis,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
    };
  }

  /**
   * Retrieves dropdown filter options for the activity feed
   */
  async getFilters() {
    const [repositories, students] = await Promise.all([
      Repository.find().select("_id name fullName primaryLanguage").sort({ name: 1 }).lean(),
      Student.find({ isActive: true })
        .select("_id fullName name githubUsername avatarUrl department")
        .sort({ fullName: 1 })
        .lean(),
    ]);

    return {
      types: [
        { value: "all", label: "All Activity" },
        { value: "commit", label: "Git Commits" },
        { value: "pull_request", label: "Pull Requests" },
        { value: "issue", label: "Issues" },
        { value: "review", label: "Peer Reviews" },
      ],
      repositories: repositories.map((r) => ({
        _id: r._id,
        name: r.name,
        fullName: r.fullName,
        primaryLanguage: r.primaryLanguage || "",
      })),
      students: students.map((s) => ({
        _id: s._id,
        fullName: s.fullName || s.name,
        githubUsername: s.githubUsername,
        avatarUrl: s.avatarUrl || "",
        department: s.department,
      })),
    };
  }
}

export const activityService = new ActivityService();
