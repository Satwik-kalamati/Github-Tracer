import { Student } from "../../models/Student.js";
import { Contribution } from "../../models/Contribution.js";
import { Commit } from "../../models/Commit.js";
import { Repository } from "../../models/Repository.js";
import { Project } from "../../models/Project.js";
import { Milestone } from "../../models/Milestone.js";
import { GithubAccount } from "../../models/GithubAccount.js";
import { ApiError } from "../../utils/ApiError.js";

export class ReportsService {
  /**
   * Generates weekly departmental activity and compliance report
   */
  async getWeeklyReport({ department = "CSE", batch, weekOffset = 0 }) {
    const now = new Date();
    const targetDate = new Date(now);
    targetDate.setDate(targetDate.getDate() - parseInt(weekOffset, 10) * 7);

    // Calculate start of week (Monday) and end of week (Sunday)
    const day = targetDate.getDay();
    const diffToMonday = targetDate.getDate() - day + (day === 0 ? -6 : 1);
    const startOfWeek = new Date(targetDate.setDate(diffToMonday));
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    const studentQuery = { department, role: "student", isActive: true };
    if (batch) studentQuery.batch = batch;

    const students = await Student.find(studentQuery).select("_id name email rollNumber githubUsername").lean();
    const studentIds = students.map((s) => s._id);

    const [
      contributions,
      activeStudentIds,
      weeklyCommitsCount,
      weeklyMilestonesCompleted,
      weeklyMilestonesDue,
    ] = await Promise.all([
      Contribution.find({
        studentId: { $in: studentIds },
        date: { $gte: startOfWeek, $lte: endOfWeek },
      }).lean(),
      Contribution.distinct("studentId", {
        studentId: { $in: studentIds },
        date: { $gte: startOfWeek, $lte: endOfWeek },
        totalContributions: { $gt: 0 },
      }),
      Commit.countDocuments({
        studentId: { $in: studentIds },
        committedDate: { $gte: startOfWeek, $lte: endOfWeek },
      }),
      Milestone.countDocuments({
        completedAt: { $gte: startOfWeek, $lte: endOfWeek },
        status: "completed",
      }),
      Milestone.countDocuments({
        dueDate: { $gte: startOfWeek, $lte: endOfWeek },
      }),
    ]);

    let totalContributions = 0;
    let linesAdded = 0;
    let linesDeleted = 0;

    contributions.forEach((c) => {
      totalContributions += c.totalContributions || 0;
      linesAdded += c.linesAdded || 0;
      linesDeleted += c.linesDeleted || 0;
    });

    const activeSet = new Set(activeStudentIds.map(String));
    const inactiveStudents = students
      .filter((s) => !activeSet.has(String(s._id)))
      .map((s) => ({
        studentId: s._id,
        name: s.name,
        rollNumber: s.rollNumber,
        email: s.email,
        githubUsername: s.githubUsername,
      }));

    return {
      department,
      period: {
        startDate: startOfWeek.toISOString().split("T")[0],
        endDate: endOfWeek.toISOString().split("T")[0],
      },
      summary: {
        totalStudents: students.length,
        activeStudents: activeStudentIds.length,
        inactiveStudentsCount: inactiveStudents.length,
        participationRate:
          students.length > 0
            ? Math.round((activeStudentIds.length / students.length) * 100)
            : 0,
        totalContributions,
        totalCommits: weeklyCommitsCount,
        linesAdded,
        linesDeleted,
      },
      academicProgress: {
        milestonesDue: weeklyMilestonesDue,
        milestonesCompleted: weeklyMilestonesCompleted,
      },
      inactiveStudentsFlagged: inactiveStudents,
    };
  }

  /**
   * Generates monthly departmental performance and project delivery report
   */
  async getMonthlyReport({ department = "CSE", month, year }) {
    const targetYear = parseInt(year || new Date().getFullYear(), 10);
    const targetMonth = parseInt(month || new Date().getMonth() + 1, 10);

    const startDate = new Date(Date.UTC(targetYear, targetMonth - 1, 1));
    const endDate = new Date(Date.UTC(targetYear, targetMonth, 0, 23, 59, 59, 999));

    const studentQuery = { department, role: "student", isActive: true };
    const students = await Student.find(studentQuery).select("_id").lean();
    const studentIds = students.map((s) => s._id);

    const [
      activeStudentIds,
      contributionsAgg,
      totalCommits,
      totalProjects,
      completedProjects,
    ] = await Promise.all([
      Contribution.distinct("studentId", {
        studentId: { $in: studentIds },
        date: { $gte: startDate, $lte: endDate },
        totalContributions: { $gt: 0 },
      }),
      Contribution.aggregate([
        {
          $match: {
            studentId: { $in: studentIds },
            date: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: null,
            totalContributions: { $sum: "$totalContributions" },
            linesAdded: { $sum: "$linesAdded" },
            linesDeleted: { $sum: "$linesDeleted" },
          },
        },
      ]),
      Commit.countDocuments({
        studentId: { $in: studentIds },
        committedDate: { $gte: startDate, $lte: endDate },
      }),
      Project.countDocuments({ department }),
      Project.countDocuments({ department, status: "completed" }),
    ]);

    const stats = contributionsAgg[0] || {
      totalContributions: 0,
      linesAdded: 0,
      linesDeleted: 0,
    };

    return {
      department,
      period: {
        month: targetMonth,
        year: targetYear,
        startDate: startDate.toISOString().split("T")[0],
        endDate: endDate.toISOString().split("T")[0],
      },
      activityMetrics: {
        totalStudents: students.length,
        activeStudentsCount: activeStudentIds.length,
        participationRate:
          students.length > 0
            ? Math.round((activeStudentIds.length / students.length) * 100)
            : 0,
        totalContributions: stats.totalContributions,
        totalCommits,
        linesAdded: stats.linesAdded,
        linesDeleted: stats.linesDeleted,
      },
      projectThroughput: {
        totalProjects,
        completedProjects,
        completionRate:
          totalProjects > 0
            ? Math.round((completedProjects / totalProjects) * 100)
            : 0,
      },
    };
  }

  /**
   * Generates detailed student individual performance report
   */
  async getStudentReport(studentId, requester) {
    if (requester.role === "student" && !requester._id.equals(studentId)) {
      throw new ApiError(
        403,
        "Access forbidden: You can only view your own report dossier."
      );
    }

    const student = await Student.findById(studentId).lean();
    if (!student) {
      throw new ApiError(404, "Student not found.");
    }

    const [githubAccount, repositories, totalCommits, projects] =
      await Promise.all([
        GithubAccount.findOne({ studentId, isActive: true }).lean(),
        Repository.find({ studentId }).lean(),
        Commit.countDocuments({ studentId }),
        Project.find({
          $or: [{ leadStudentId: studentId }, { "teamMembers.studentId": studentId }],
        }).lean(),
      ]);

    return {
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        rollNumber: student.rollNumber,
        department: student.department,
        batch: student.batch,
        section: student.section,
        role: student.role,
        githubUsername: student.githubUsername,
      },
      githubStatus: {
        connected: Boolean(githubAccount),
        username: githubAccount?.username || null,
        publicRepos: githubAccount?.totalPublicRepos || 0,
        followersCount: githubAccount?.followersCount || 0,
        lastSyncedAt: githubAccount?.lastSyncedAt || null,
      },
      academicProjects: {
        totalProjects: projects.length,
        projects: projects.map((p) => ({
          title: p.title,
          code: p.code,
          status: p.status,
          progressPercentage: p.progressPercentage,
        })),
      },
      repositoryStats: {
        totalTracked: repositories.filter((r) => r.isTracking).length,
        totalCommits,
      },
    };
  }
}

export const reportsService = new ReportsService();
