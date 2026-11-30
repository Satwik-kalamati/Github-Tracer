import mongoose from "mongoose";

const pullRequestSchema = new mongoose.Schema(
  {
    githubId: {
      type: String,
      required: [true, "GitHub Pull Request ID is required"],
      unique: true,
      index: true,
    },
    number: {
      type: Number,
      required: [true, "Pull request number is required"],
      index: true,
    },
    repository: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Repository",
      required: [true, "Repository reference is required"],
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      default: null,
      index: true,
    },
    authorLogin: {
      type: String,
      required: [true, "Author login is required"],
      trim: true,
      lowercase: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Pull request title is required"],
      trim: true,
    },
    body: {
      type: String,
      default: "",
    },
    state: {
      type: String,
      enum: ["open", "closed"],
      default: "open",
      required: true,
      index: true,
    },
    merged: {
      type: Boolean,
      default: false,
      index: true,
    },
    status: {
      type: String,
      enum: ["open", "merged", "closed"],
      default: "open",
      index: true,
    },
    createdAt: {
      type: Date,
      required: [true, "Creation date is required"],
      index: true,
    },
    mergedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    additions: {
      type: Number,
      default: 0,
    },
    deletions: {
      type: Number,
      default: 0,
    },
    changedFiles: {
      type: Number,
      default: 0,
    },
    commentsCount: {
      type: Number,
      default: 0,
    },
    reviewCommentsCount: {
      type: Number,
      default: 0,
    },
    reviewers: [
      {
        login: { type: String, required: true },
        student: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Student",
          default: null,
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
          default: "PENDING",
        },
      },
    ],
    url: {
      type: String,
      required: [true, "Pull request URL is required"],
    },
    headBranch: {
      type: String,
      default: "",
    },
    baseBranch: {
      type: String,
      default: "main",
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

// Derive status automatically before saving
pullRequestSchema.pre("save", function () {
  if (this.merged || this.mergedAt) {
    this.status = "merged";
  } else if (this.state === "closed") {
    this.status = "closed";
  } else {
    this.status = "open";
  }
});

// Compound indexes for optimal queries
pullRequestSchema.index({ student: 1, createdAt: -1 });
pullRequestSchema.index({ repository: 1, status: 1 });
pullRequestSchema.index({ repository: 1, number: 1 });
pullRequestSchema.index({ authorLogin: 1, createdAt: -1 });

export const PullRequest =
  mongoose.models.PullRequest ||
  mongoose.model("PullRequest", pullRequestSchema);

export default PullRequest;
