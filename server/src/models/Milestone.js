import mongoose from "mongoose";

const milestoneSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project reference is required"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Milestone title is required"],
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    dueDate: {
      type: Date,
      required: [true, "Due date is required"],
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "in_progress", "completed", "overdue"],
      default: "pending",
      index: true,
    },
    deliverables: [
      {
        title: { type: String, required: true },
        completed: { type: Boolean, default: false },
        url: { type: String, default: "" },
      },
    ],
    order: {
      type: Number,
      default: 1,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    mentorFeedback: {
      type: String,
      default: "",
    },
    mentorRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      default: null,
    },
    reviewedAt: {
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

milestoneSchema.index({ projectId: 1, order: 1 });
milestoneSchema.index({ projectId: 1, dueDate: 1 });
milestoneSchema.index({ status: 1, dueDate: 1 });

export const Milestone =
  mongoose.models.Milestone || mongoose.model("Milestone", milestoneSchema);
