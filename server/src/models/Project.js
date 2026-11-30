import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Project title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      sparse: true,
      index: true,
    },
    description: {
      type: String,
      default: "",
    },
    department: {
      type: String,
      default: "CSE",
      index: true,
    },
    batch: {
      type: String,
      default: "2023-2027",
      index: true,
    },
    semester: {
      type: Number,
      default: 6,
    },
    academicYear: {
      type: String,
      default: "2026-2027",
    },
    leadStudentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Lead student is required"],
      index: true,
    },
    teamMembers: [
      {
        studentId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Student",
          required: true,
        },
        role: {
          type: String,
          default: "member",
        },
        joinedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    mentorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      default: null,
      index: true,
    },
    repositoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Repository",
      default: null,
      index: true,
    },
    repositoryUrl: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: [
        "draft",
        "submitted",
        "in_progress",
        "review",
        "completed",
        "archived",
      ],
      default: "in_progress",
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    progressPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    targetCompletionDate: {
      type: Date,
      default: null,
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

projectSchema.index({ leadStudentId: 1, status: 1 });
projectSchema.index({ "teamMembers.studentId": 1 });
projectSchema.index({ mentorId: 1, status: 1 });
projectSchema.index({ department: 1, batch: 1 });

export const Project =
  mongoose.models.Project || mongoose.model("Project", projectSchema);
