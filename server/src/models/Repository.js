import mongoose from "mongoose";

const repositorySchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: false,
      default: null,
      index: true,
    },
    // Alias reference for unified query support
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: false,
      default: null,
      index: true,
    },
    githubAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GithubAccount",
      required: false,
      default: null,
      index: true,
    },
    githubRepoId: {
      type: String,
      required: [true, "GitHub repository ID is required"],
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Repository name is required"],
      trim: true,
    },
    fullName: {
      type: String,
      required: [true, "Full repository name is required"],
      trim: true,
      index: true,
    },
    owner: {
      login: { type: String, required: true },
      id: { type: String, required: true },
      avatarUrl: { type: String, default: "" },
    },
    description: {
      type: String,
      default: "",
    },
    htmlUrl: {
      type: String,
      required: true,
    },
    defaultBranch: {
      type: String,
      default: "main",
    },
    isPrivate: {
      type: Boolean,
      default: false,
    },
    isFork: {
      type: Boolean,
      default: false,
    },
    forksCount: {
      type: Number,
      default: 0,
    },
    forks: {
      type: Number,
      default: 0,
    },
    stargazersCount: {
      type: Number,
      default: 0,
    },
    stars: {
      type: Number,
      default: 0,
    },
    watchersCount: {
      type: Number,
      default: 0,
    },
    openIssuesCount: {
      type: Number,
      default: 0,
    },
    openIssues: {
      type: Number,
      default: 0,
    },
    size: {
      type: Number,
      default: 0,
    },
    primaryLanguage: {
      type: String,
      default: "Unknown",
      index: true,
    },
    languages: [
      {
        name: { type: String, required: true },
        bytes: { type: Number, default: 0 },
        percentage: { type: Number, default: 0 },
      },
    ],
    topics: {
      type: [String],
      default: [],
      index: true,
    },
    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "public",
    },
    pushedAt: {
      type: Date,
      default: null,
      index: true,
    },
    repoCreatedAt: {
      type: Date,
      default: null,
    },
    repoUpdatedAt: {
      type: Date,
      default: null,
    },
    syncStatus: {
      type: String,
      enum: ["idle", "syncing", "completed", "failed"],
      default: "idle",
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    isTracking: {
      type: Boolean,
      default: true,
      index: true,
    },
    isTracked: {
      type: Boolean,
      default: true,
      index: true,
    },
    trackedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      default: null,
    },
    courseRef: {
      type: String,
      default: "",
    },
    // Cached cohort and metric counts
    commitCount: {
      type: Number,
      default: 0,
    },
    prCount: {
      type: Number,
      default: 0,
    },
    issueCount: {
      type: Number,
      default: 0,
    },
    contributorCount: {
      type: Number,
      default: 0,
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

// Synchronize duplicate/alias fields before saving
repositorySchema.pre("save", function () {
  if (this.studentId && !this.student) this.student = this.studentId;
  if (this.student && !this.studentId) this.studentId = this.student;

  if (this.stargazersCount !== undefined && (!this.stars || this.stars === 0)) {
    this.stars = this.stargazersCount;
  }
  if (this.stars !== undefined && (!this.stargazersCount || this.stargazersCount === 0)) {
    this.stargazersCount = this.stars;
  }

  if (this.forksCount !== undefined && (!this.forks || this.forks === 0)) {
    this.forks = this.forksCount;
  }
  if (this.forks !== undefined && (!this.forksCount || this.forksCount === 0)) {
    this.forksCount = this.forks;
  }

  if (this.openIssuesCount !== undefined && (!this.openIssues || this.openIssues === 0)) {
    this.openIssues = this.openIssuesCount;
  }
  if (this.openIssues !== undefined && (!this.openIssuesCount || this.openIssuesCount === 0)) {
    this.openIssuesCount = this.openIssues;
  }

  if (this.isTracked !== undefined) {
    this.isTracking = this.isTracked;
  } else if (this.isTracking !== undefined) {
    this.isTracked = this.isTracking;
  }
});

// Compound indexes for optimal querying
repositorySchema.index({ studentId: 1, fullName: 1 }, { unique: true });
repositorySchema.index({ studentId: 1, pushedAt: -1 });
repositorySchema.index({ studentId: 1, primaryLanguage: 1 });
repositorySchema.index({ studentId: 1, isTracking: 1 });
repositorySchema.index({ student: 1, isTracked: 1 });
repositorySchema.index({ isTracked: 1, lastSyncedAt: 1 });

export const Repository =
  mongoose.models.Repository || mongoose.model("Repository", repositorySchema);

export default Repository;
