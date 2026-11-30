import { Milestone } from "../../models/Milestone.js";
import { Project } from "../../models/Project.js";
import { ApiError } from "../../utils/ApiError.js";

export class MilestoneService {
  /**
   * Recalculates project completion percentage based on completed milestones
   */
  async recalculateProjectProgress(projectId) {
    const [total, completed] = await Promise.all([
      Milestone.countDocuments({ projectId }),
      Milestone.countDocuments({ projectId, status: "completed" }),
    ]);

    const progressPercentage =
      total > 0 ? Math.round((completed / total) * 100) : 0;

    await Project.findByIdAndUpdate(projectId, { progressPercentage });
    return progressPercentage;
  }

  /**
   * Retrieves all milestones for a given project
   */
  async getMilestonesByProjectId(projectId, requester) {
    const project = await Project.findById(projectId);
    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    if (requester.role === "student") {
      const isLead = project.leadStudentId.equals(requester._id);
      const isMember = project.teamMembers.some((m) =>
        m.studentId.equals(requester._id)
      );
      if (!isLead && !isMember) {
        throw new ApiError(
          403,
          "Access forbidden: You cannot view milestones for this project."
        );
      }
    }

    return Milestone.find({ projectId }).sort({ order: 1 });
  }

  /**
   * Creates a new milestone and updates project progress
   */
  async createMilestone(data, requester) {
    const { projectId, title, description, dueDate, deliverables, order } =
      data;

    const project = await Project.findById(projectId);
    if (!project) {
      throw new ApiError(404, "Project not found.");
    }

    if (requester.role === "student") {
      const isLead = project.leadStudentId.equals(requester._id);
      const isMember = project.teamMembers.some((m) =>
        m.studentId.equals(requester._id)
      );
      if (!isLead && !isMember) {
        throw new ApiError(
          403,
          "Access forbidden: Only project members can add milestones."
        );
      }
    }

    const milestone = await Milestone.create({
      projectId,
      title,
      description: description || "",
      dueDate: new Date(dueDate),
      deliverables: deliverables || [],
      order: order || 1,
      status: "pending",
    });

    await this.recalculateProjectProgress(projectId);

    return milestone;
  }

  /**
   * Updates milestone status, deliverables, or deadlines
   */
  async updateMilestone(milestoneId, data, requester) {
    const milestone = await Milestone.findById(milestoneId);
    if (!milestone) {
      throw new ApiError(404, "Milestone not found.");
    }

    const project = await Project.findById(milestone.projectId);
    if (requester.role === "student") {
      const isLead = project.leadStudentId.equals(requester._id);
      const isMember = project.teamMembers.some((m) =>
        m.studentId.equals(requester._id)
      );
      if (!isLead && !isMember) {
        throw new ApiError(
          403,
          "Access forbidden: You cannot modify this milestone."
        );
      }
    }

    const allowedFields = [
      "title",
      "description",
      "dueDate",
      "status",
      "deliverables",
      "order",
    ];

    allowedFields.forEach((field) => {
      if (data[field] !== undefined) {
        milestone[field] = data[field];
      }
    });

    if (data.status === "completed" && !milestone.completedAt) {
      milestone.completedAt = new Date();
    } else if (data.status && data.status !== "completed") {
      milestone.completedAt = null;
    }

    await milestone.save();
    await this.recalculateProjectProgress(milestone.projectId);

    return milestone;
  }

  /**
   * Review milestone by faculty mentor with ratings and qualitative feedback
   */
  async reviewMilestone(milestoneId, reviewData, mentor) {
    const milestone = await Milestone.findById(milestoneId);
    if (!milestone) {
      throw new ApiError(404, "Milestone not found.");
    }

    const { mentorFeedback, mentorRating, status } = reviewData;

    if (mentorFeedback !== undefined) milestone.mentorFeedback = mentorFeedback;
    if (mentorRating !== undefined) milestone.mentorRating = mentorRating;
    if (status !== undefined) milestone.status = status;

    if (status === "completed" && !milestone.completedAt) {
      milestone.completedAt = new Date();
    }

    milestone.reviewedBy = mentor._id;
    milestone.reviewedAt = new Date();

    await milestone.save();
    await this.recalculateProjectProgress(milestone.projectId);

    return milestone;
  }

  /**
   * Deletes a milestone and recalculates progress
   */
  async deleteMilestone(milestoneId, requester) {
    const milestone = await Milestone.findById(milestoneId);
    if (!milestone) {
      throw new ApiError(404, "Milestone not found.");
    }

    const project = await Project.findById(milestone.projectId);
    if (
      requester.role === "student" &&
      !project.leadStudentId.equals(requester._id)
    ) {
      throw new ApiError(
        403,
        "Access forbidden: Only project leads can delete milestones."
      );
    }

    const projectId = milestone.projectId;
    await Milestone.deleteOne({ _id: milestoneId });
    await this.recalculateProjectProgress(projectId);

    return { message: "Milestone deleted successfully." };
  }
}

export const milestoneService = new MilestoneService();
