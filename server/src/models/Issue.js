import mongoose from "mongoose";

const issueSchema = new mongoose.Schema(
  {
    githubId: {
      type: String,
      required: [true, "GitHub Issue ID is required"],
      unique: true,
      index: true,
    },
    number: {
      type: Number,
      required: [true, "Issue number is required"],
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
      required: [true, "Issue title is required"],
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
    labels: {
      type: [String],
      default: [],
    },
    commentsCount: {
      type: Number,
      default: 0,
    },
    createdAt: {
      type: Date,
      required: [true, "Creation date is required"],
      index: true,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    url: {
      type: String,
      required: [true, "Issue URL is required"],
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

// High-performance compound indexes
issueSchema.index({ student: 1, createdAt: -1 });
issueSchema.index({ repository: 1, state: 1 });
issueSchema.index({ repository: 1, number: 1 });
issueSchema.index({ authorLogin: 1, createdAt: -1 });

export const Issue =
  mongoose.models.Issue || mongoose.model("Issue", issueSchema);

export default Issue;
