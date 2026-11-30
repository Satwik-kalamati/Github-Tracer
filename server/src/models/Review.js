import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    githubId: {
      type: String,
      required: [true, "GitHub Review ID is required"],
      unique: true,
      index: true,
    },
    pullRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PullRequest",
      required: [true, "Pull Request reference is required"],
      index: true,
    },
    repository: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Repository",
      required: [true, "Repository reference is required"],
      index: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      default: null,
      index: true,
    },
    reviewerLogin: {
      type: String,
      required: [true, "Reviewer login is required"],
      trim: true,
      lowercase: true,
      index: true,
    },
    state: {
      type: String,
      enum: [
        "APPROVED",
        "CHANGES_REQUESTED",
        "COMMENTED",
        "PENDING",
        "DISMISSED",
      ],
      required: true,
      index: true,
    },
    body: {
      type: String,
      default: "",
    },
    submittedAt: {
      type: Date,
      required: [true, "Review submission date is required"],
      index: true,
    },
    url: {
      type: String,
      default: "",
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

// High-performance indexes
reviewSchema.index({ reviewer: 1, submittedAt: -1 });
reviewSchema.index({ pullRequest: 1, submittedAt: -1 });
reviewSchema.index({ repository: 1, submittedAt: -1 });

export const Review =
  mongoose.models.Review || mongoose.model("Review", reviewSchema);

export default Review;
