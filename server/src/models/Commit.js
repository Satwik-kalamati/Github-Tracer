import mongoose from "mongoose";

const commitSchema = new mongoose.Schema(
  {
    repositoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Repository",
      required: [true, "Repository reference is required"],
      index: true,
    },
    // Alias reference for unified query support
    repository: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Repository",
      index: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: [true, "Student reference is required"],
      index: true,
    },
    // Alias reference for unified query support
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      index: true,
    },
    githubAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GithubAccount",
      required: false,
      default: null,
      index: true,
    },
    sha: {
      type: String,
      required: [true, "Commit SHA is required"],
      trim: true,
      index: true,
    },
    message: {
      type: String,
      required: [true, "Commit message is required"],
      trim: true,
    },
    author: {
      name: { type: String, default: "" },
      email: { type: String, default: "" },
      date: { type: Date, default: null },
      username: { type: String, default: "" },
      avatarUrl: { type: String, default: "" },
    },
    authorLogin: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
      index: true,
    },
    authorEmail: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
      index: true,
    },
    committer: {
      name: { type: String, default: "" },
      email: { type: String, default: "" },
      date: { type: Date, default: null },
    },
    committedDate: {
      type: Date,
      required: [true, "Committed date is required"],
      index: true,
    },
    url: {
      type: String,
      required: true,
    },
    stats: {
      additions: { type: Number, default: 0 },
      deletions: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
    additions: {
      type: Number,
      default: 0,
    },
    deletions: {
      type: Number,
      default: 0,
    },
    filesChanged: {
      type: Number,
      default: 0,
    },
    branch: {
      type: String,
      default: "main",
      index: true,
    },
    verified: {
      type: Boolean,
      default: false,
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
commitSchema.pre("save", function () {
  if (this.studentId && !this.student) this.student = this.studentId;
  if (this.student && !this.studentId) this.studentId = this.student;

  if (this.repositoryId && !this.repository) this.repository = this.repositoryId;
  if (this.repository && !this.repositoryId) this.repositoryId = this.repository;

  if (this.stats?.additions !== undefined && (!this.additions || this.additions === 0)) {
    this.additions = this.stats.additions;
  }
  if (this.additions && (!this.stats || !this.stats.additions)) {
    this.stats = this.stats || {};
    this.stats.additions = this.additions;
  }

  if (this.stats?.deletions !== undefined && (!this.deletions || this.deletions === 0)) {
    this.deletions = this.stats.deletions;
  }
  if (this.deletions && (!this.stats || !this.stats.deletions)) {
    this.stats = this.stats || {};
    this.stats.deletions = this.deletions;
  }

  if (this.author?.username && !this.authorLogin) {
    this.authorLogin = this.author.username.toLowerCase();
  }
  if (this.author?.email && !this.authorEmail) {
    this.authorEmail = this.author.email.toLowerCase();
  }
});

// High-performance compound indexes for queries and activity aggregation
commitSchema.index({ repositoryId: 1, sha: 1 }, { unique: true });
commitSchema.index({ repositoryId: 1, committedDate: -1 });
commitSchema.index({ studentId: 1, committedDate: -1 });
commitSchema.index({ studentId: 1, repositoryId: 1, committedDate: -1 });
commitSchema.index({ repository: 1, sha: 1 });
commitSchema.index({ student: 1, committedDate: -1 });
commitSchema.index({ authorLogin: 1, committedDate: -1 });

export const Commit =
  mongoose.models.Commit || mongoose.model("Commit", commitSchema);

export default Commit;
