import { Project } from "../../models/Project.js";
import { Milestone } from "../../models/Milestone.js";
import { ApiError } from "../../utils/ApiError.js";

export class ProjectService {
  /**
   * Retrieves paginated projects with filters and student data isolation
   */
  async getProjects({
    requester,
    studentId,
    department,
    batch,
    status,
    search,
    page = 1,
    limit = 10,
  }) {
    const query = {};

    // Enforce student isolation: students see projects they lead or are members of
    if (requester.role === "student") {
      query.$or = [
        { leadStudentId: requester._id },
        { "teamMembers.studentId": requester._id },
      ];
    } else if (studentId) {
      query.$or = [
        { leadStudentId: studentId },
        { "teamMembers.studentId": studentId },
      ];
    }

    if (department) query.department = department;
    if (batch) query.batch = batch;
    if (status) query.status = status;

    if (search) {
      query.$or = [
        ...(query.$or || []),
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { code: { $regex: search, $options: "i" } },
      ];
    }

    const currentPage = Math.max(1, parseInt(page, 10));
    const perPage = Math.max(1, Math.min(100, parseInt(limit, 10)));
    const skip = (currentPage - 1) * perPage;

    const [projects, totalCount] = await Promise.all([
      Project.find(query)
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(perPage)
        .populate("leadStudentId", "name email rollNumber githubUsername")
        .populate("mentorId", "name email department")
        .populate("repositoryId", "name fullName htmlUrl primaryLanguage")
        .lean(),
      Project.countDocuments(query),
    ]);

    const totalPages = Math.ceil(totalCount / perPage) || 1;

    return {
      projects,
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
   * Retrieves project detail and associated milestones
   */
  async getProjectById(projectId, requester) {
    const project = await Project.findById(projectId)
      .populate("leadStudentId", "name email rollNumber githubUsername")
      .populate("teamMembers.studentId", "name email rollNumber githubUsername")
      .populate("mentorId", "name email department")
      .populate("repositoryId", "name fullName htmlUrl primaryLanguage stargazersCount forksCount");

    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    // Role-based access validation
    if (requester.role === "student") {
      const isLead = project.leadStudentId._id.equals(requester._id);
      const isMember = project.teamMembers.some((m) =>
        m.studentId._id.equals(requester._id)
      );

      if (!isLead && !isMember) {
        throw new ApiError(
          403,
          "Access forbidden: You are not a member of this project."
        );
      }
    }

    const milestones = await Milestone.find({ projectId }).sort({ order: 1 });

    return {
      ...project.toObject(),
      milestones,
    };
  }

  /**
   * Registers a new student academic project
   */
  async createProject(data, leadStudentId) {
    const {
      title,
      description,
      department,
      batch,
      semester,
      academicYear,
      teamMembers,
      mentorId,
      repositoryId,
      repositoryUrl,
      targetCompletionDate,
      tags,
    } = data;

    const projectCode =
      data.code || `PRJ-${Date.now().toString(36).toUpperCase()}`;

    const project = await Project.create({
      title,
      code: projectCode,
      description: description || "",
      department: department || "CSE",
      batch: batch || "2023-2027",
      semester: semester || 6,
      academicYear: academicYear || "2026-2027",
      leadStudentId,
      teamMembers: teamMembers || [],
      mentorId: mentorId || null,
      repositoryId: repositoryId || null,
      repositoryUrl: repositoryUrl || "",
      targetCompletionDate: targetCompletionDate
        ? new Date(targetCompletionDate)
        : null,
      tags: tags || [],
      status: "in_progress",
    });

    return project;
  }

  /**
   * Updates an existing project
   */
  async updateProject(projectId, updateData, requester) {
    const project = await Project.findById(projectId);
    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    // Check permissions
    if (requester.role === "student") {
      const isLead = project.leadStudentId.equals(requester._id);
      if (!isLead) {
        throw new ApiError(
          403,
          "Access forbidden: Only the project lead can update project details."
        );
      }
    }

    const allowedFields = [
      "title",
      "description",
      "repositoryId",
      "repositoryUrl",
      "targetCompletionDate",
      "tags",
      "status",
      "mentorId",
      "teamMembers",
    ];

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        project[field] = updateData[field];
      }
    });

    if (updateData.status === "completed" && !project.completedAt) {
      project.completedAt = new Date();
    }

    await project.save();
    return project;
  }

  /**
   * Deletes a project and its milestones
   */
  async deleteProject(projectId, requester) {
    const project = await Project.findById(projectId);
    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    if (
      requester.role === "student" &&
      !project.leadStudentId.equals(requester._id)
    ) {
      throw new ApiError(
        403,
        "Access forbidden: Only the project lead can delete this project."
      );
    }

    await Promise.all([
      Project.deleteOne({ _id: projectId }),
      Milestone.deleteMany({ projectId }),
    ]);

    return { message: "Project and associated milestones deleted successfully." };
  }
}

export const projectService = new ProjectService();
