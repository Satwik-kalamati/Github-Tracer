import mongoose from "mongoose";

const syncRunSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      default: null,
      index: true,
    },
    repository: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Repository",
      default: null,
      index: true,
    },
    type: {
      type: String,
      enum: ["initial", "incremental", "webhook", "manual", "scheduled"],
      default: "incremental",
      required: true,
      index: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    finishedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ["running", "success", "failed", "partial"],
      default: "running",
      index: true,
    },
    counts: {
      commits: { type: Number, default: 0 },
      prs: { type: Number, default: 0 },
      issues: { type: Number, default: 0 },
      reviews: { type: Number, default: 0 },
      repos: { type: Number, default: 0 },
    },
    errors: {
      type: [String],
      default: [],
    },
    rateLimitRemainingAtEnd: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
    suppressReservedKeysWarning: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// High performance compound indexes
syncRunSchema.index({ student: 1, startedAt: -1 });
syncRunSchema.index({ repository: 1, startedAt: -1 });
syncRunSchema.index({ status: 1, startedAt: -1 });

export const SyncRun =
  mongoose.models.SyncRun || mongoose.model("SyncRun", syncRunSchema);

export default SyncRun;
