import mongoose from "mongoose";
import { Student } from "../../models/Student.js";
import { Commit } from "../../models/Commit.js";
import { PullRequest } from "../../models/PullRequest.js";
import { Issue } from "../../models/Issue.js";
import { Review } from "../../models/Review.js";
import { Contribution } from "../../models/Contribution.js";
import { Repository } from "../../models/Repository.js";
import { Setting } from "../../models/Setting.js";

export class ContributorsService {
  /**
   * Retrieves list of contributors with comprehensive multi-metric comparison
   */
  async getContributors(requester, filters = {}) {
    const {
      search,
      department,
      batch,
      repositoryId,
      sortBy = "score",
      sortOrder = "desc",
      page = 1,
      limit = 15,
    } = filters;

    // Student filter criteria
    const studentQuery = { isActive: true };

    if (department && department !== "all") {
      studentQuery.department = department;
    }
    if (batch && batch !== "all") {
      studentQuery.batch = batch;
    }

    if (search && search.trim()) {
      const s = search.trim();
      studentQuery.$or = [
        { fullName: { $regex: s, $options: "i" } },
        { name: { $regex: s, $options: "i" } },
        { githubUsername: { $regex: s, $options: "i" } },
        { rollNumber: { $regex: s, $options: "i" } },
      ];
    }

    // Repository-specific contributor filtering
    let repoStudentIds = null;
    if (repositoryId && repositoryId !== "all") {
      const repoObjId = mongoose.Types.ObjectId.isValid(repositoryId)
        ? new mongoose.Types.ObjectId(repositoryId)
        : null;

      if (repoObjId) {
        const [commitContribs, prContribs, issueContribs] = await Promise.all([
          Commit.distinct("studentId", {
            $or: [{ repositoryId: repoObjId }, { repository: repoObjId }],
          }),
          PullRequest.distinct("student", { repository: repoObjId }),
          Issue.distinct("student", { repository: repoObjId }),
        ]);

        const combined = new Set([
          ...commitContribs.map(String),
          ...prContribs.map(String),
          ...issueContribs.map(String),
        ]);
        repoStudentIds = Array.from(combined).filter(Boolean);
        studentQuery._id = { $in: repoStudentIds };
      }
    }

    const students = await Student.find(studentQuery)
      .select(
        "_id fullName name githubUsername rollNumber department batch section avatarUrl avatar activityScore totalContributions lastSyncedAt syncStatus"
      )
      .lean();

    const studentIds = students.map((s) => s._id);

    // Fetch scoring weights
    const scoringSetting = await Setting.findOne({ key: "scoring_weights" }).lean();
    const weights = scoringSetting?.value || {
      commits: 30,
      pullRequests: 25,
      issues: 15,
      codeReviews: 15,
      repositories: 10,
      activeDays: 5,
    };

    // Calculate aggregated metrics per student in parallel
    const [
      commitStats,
      prStats,
      issueStats,
      reviewStats,
      repoStats,
      contributionStats,
      repoLanguages,
    ] = await Promise.all([
      // Commits aggregation (count, additions, deletions)
      Commit.aggregate([
        { $match: { studentId: { $in: studentIds } } },
        {
          $group: {
            _id: "$studentId",
            count: { $sum: 1 },
            additions: { $sum: { $ifNull: ["$additions", 0] } },
            deletions: { $sum: { $ifNull: ["$deletions", 0] } },
            distinctRepos: { $addToSet: "$repositoryId" },
          },
        },
      ]),

      // Pull requests aggregation (total, merged)
      PullRequest.aggregate([
        { $match: { student: { $in: studentIds } } },
        {
          $group: {
            _id: "$student",
            total: { $sum: 1 },
            merged: {
              $sum: {
                $cond: [
                  {
                    $or: [
                      { $eq: ["$state", "merged"] },
                      { $eq: ["$status", "merged"] },
                      { $eq: ["$merged", true] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            open: {
              $sum: { $cond: [{ $eq: ["$state", "open"] }, 1, 0] },
            },
          },
        },
      ]),

      // Issues aggregation (total, closed)
      Issue.aggregate([
        { $match: { student: { $in: studentIds } } },
        {
          $group: {
            _id: "$student",
            total: { $sum: 1 },
            closed: {
              $sum: { $cond: [{ $eq: ["$state", "closed"] }, 1, 0] },
            },
            open: {
              $sum: { $cond: [{ $eq: ["$state", "open"] }, 1, 0] },
            },
          },
        },
      ]),

      // Reviews aggregation
      Review.aggregate([
        { $match: { reviewer: { $in: studentIds } } },
        {
          $group: {
            _id: "$reviewer",
            count: { $sum: 1 },
          },
        },
      ]),

      // Repositories count
      Repository.aggregate([
        { $match: { studentId: { $in: studentIds } } },
        {
          $group: {
            _id: "$studentId",
            count: { $sum: 1 },
          },
        },
      ]),

      // Streak & active days from Contributions
      Contribution.aggregate([
        { $match: { studentId: { $in: studentIds }, totalContributions: { $gt: 0 } } },
        {
          $group: {
            _id: "$studentId",
            activeDays: { $sum: 1 },
            totalContributions: { $sum: "$totalContributions" },
          },
        },
      ]),

      // Repository languages map for language detection
      Repository.find({
        $or: [
          { studentId: { $in: studentIds } },
          ...(repoStudentIds ? [{ _id: { $in: [repositoryId] } }] : []),
        ],
      })
        .select("_id studentId primaryLanguage languages")
        .lean(),
    ]);

    // Map lookups for fast O(1) enrichment
    const commitMap = new Map();
    commitStats.forEach((c) => commitMap.set(String(c._id), c));

    const prMap = new Map();
    prStats.forEach((p) => prMap.set(String(p._id), p));

    const issueMap = new Map();
    issueStats.forEach((i) => issueMap.set(String(i._id), i));

    const reviewMap = new Map();
    reviewStats.forEach((r) => reviewMap.set(String(r._id), r.count));

    const repoMap = new Map();
    repoStats.forEach((r) => repoMap.set(String(r._id), r.count));

    const contribMap = new Map();
    contributionStats.forEach((c) => contribMap.set(String(c._id), c));

    // Map student languages
    const studentLanguagesMap = new Map();
    repoLanguages.forEach((repo) => {
      const sId = String(repo.studentId);
      if (!studentLanguagesMap.has(sId)) {
        studentLanguagesMap.set(sId, new Set());
      }
      if (repo.primaryLanguage) {
        studentLanguagesMap.get(sId).add(repo.primaryLanguage);
      }
      if (Array.isArray(repo.languages)) {
        repo.languages.forEach((l) => studentLanguagesMap.get(sId).add(l));
      }
    });

    // Assemble rich contributor objects
    const contributors = students.map((s) => {
      const sId = String(s._id);
      const c = commitMap.get(sId) || { count: 0, additions: 0, deletions: 0, distinctRepos: [] };
      const p = prMap.get(sId) || { total: 0, merged: 0, open: 0 };
      const i = issueMap.get(sId) || { total: 0, closed: 0, open: 0 };
      const reviews = reviewMap.get(sId) || 0;
      const repos = repoMap.get(sId) || (c.distinctRepos?.length || 0);
      const contrib = contribMap.get(sId) || { activeDays: 0, totalContributions: 0 };

      const activeDays = contrib.activeDays || (s.totalContributions > 0 ? Math.min(s.totalContributions, 365) : 0);
      const streak = Math.min(activeDays, 14); // approximate streak or active days

      // Dynamic weighted activity score
      const activityScore =
        s.activityScore && s.activityScore > 0
          ? s.activityScore
          : Math.round(
              c.count * (weights.commits / 10) +
                p.total * (weights.pullRequests / 5) +
                p.merged * 5 +
                i.total * (weights.issues / 5) +
                reviews * (weights.codeReviews / 5) +
                repos * (weights.repositories / 5) +
                activeDays * (weights.activeDays / 5)
            );

      const languages = Array.from(studentLanguagesMap.get(sId) || []);
      if (!languages.length && c.count > 0) {
        languages.push("JavaScript"); // standard fallback if no explicit repo language
      }

      return {
        _id: s._id,
        id: s._id,
        fullName: s.fullName || s.name || "Student Contributor",
        name: s.fullName || s.name || "Student Contributor",
        githubUsername: s.githubUsername || "",
        rollNumber: s.rollNumber || "",
        department: s.department || "CSE",
        batch: s.batch || "2024-2028",
        section: s.section || "A",
        avatarUrl: s.avatarUrl || s.avatar || "",
        commits: c.count,
        totalCommits: c.count,
        pullRequests: {
          total: p.total,
          merged: p.merged,
          open: p.open,
        },
        prsTotal: p.total,
        prsMerged: p.merged,
        issues: {
          total: i.total,
          closed: i.closed,
          open: i.open,
        },
        issuesTotal: i.total,
        issuesClosed: i.closed,
        additions: c.additions,
        deletions: c.deletions,
        netChanges: c.additions - c.deletions,
        reviews,
        repositories: repos,
        activeDays,
        streak,
        activityScore,
        score: activityScore,
        primaryLanguages: languages.slice(0, 4),
        syncStatus: s.syncStatus || "idle",
        lastSyncedAt: s.lastSyncedAt || null,
      };
    });

    // Sorting
    contributors.sort((a, b) => {
      let fieldA = 0;
      let fieldB = 0;

      switch (sortBy) {
        case "commits":
          fieldA = a.commits;
          fieldB = b.commits;
          break;
        case "pullRequests":
        case "prs":
          fieldA = a.prsTotal;
          fieldB = b.prsTotal;
          break;
        case "issues":
          fieldA = a.issuesTotal;
          fieldB = b.issuesTotal;
          break;
        case "additions":
          fieldA = a.additions;
          fieldB = b.additions;
          break;
        case "name":
          return sortOrder === "asc"
            ? a.fullName.localeCompare(b.fullName)
            : b.fullName.localeCompare(a.fullName);
        case "score":
        default:
          fieldA = a.activityScore;
          fieldB = b.activityScore;
          break;
      }

      return sortOrder === "asc" ? fieldA - fieldB : fieldB - fieldA;
    });

    // Compute cohort KPI stats
    const kpis = {
      totalContributors: contributors.length,
      activeContributors: contributors.filter((c) => c.activeDays > 0 || c.commits > 0).length,
      totalCommits: contributors.reduce((acc, c) => acc + c.commits, 0),
      totalPullRequests: contributors.reduce((acc, c) => acc + c.prsTotal, 0),
      totalMergedPRs: contributors.reduce((acc, c) => acc + c.prsMerged, 0),
      totalIssues: contributors.reduce((acc, c) => acc + c.issuesTotal, 0),
      totalLinesAdded: contributors.reduce((acc, c) => acc + c.additions, 0),
      totalLinesDeleted: contributors.reduce((acc, c) => acc + c.deletions, 0),
    };

    // Pagination
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 15));
    const totalCount = contributors.length;
    const totalPages = Math.ceil(totalCount / limitNum) || 1;
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedList = contributors.slice(startIndex, startIndex + limitNum);

    return {
      contributors: paginatedList,
      items: paginatedList,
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
   * Retrieves dropdown filter options for contributors page
   */
  async getFilters() {
    const [departments, batches, repositories] = await Promise.all([
      Student.distinct("department", { isActive: true }),
      Student.distinct("batch", { isActive: true }),
      Repository.find().select("_id name fullName primaryLanguage").sort({ name: 1 }).lean(),
    ]);

    return {
      departments: departments.filter(Boolean).sort(),
      batches: batches.filter(Boolean).sort(),
      repositories: repositories.map((r) => ({
        _id: r._id,
        name: r.name,
        fullName: r.fullName,
        primaryLanguage: r.primaryLanguage || "",
      })),
    };
  }

  /**
   * Retrieves single contributor profile details with rich metrics
   */
  async getContributorById(id) {
    const student = await Student.findById(id).lean();
    if (!student) return null;

    const [commits, pullRequests, issues] = await Promise.all([
      Commit.find({ studentId: student._id }).sort({ committedDate: -1 }).limit(10).lean(),
      PullRequest.find({ student: student._id }).sort({ createdAt: -1 }).limit(10).lean(),
      Issue.find({ student: student._id }).sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    return {
      student,
      recentCommits: commits,
      recentPullRequests: pullRequests,
      recentIssues: issues,
    };
  }
}

export const contributorsService = new ContributorsService();
