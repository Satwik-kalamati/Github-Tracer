import mongoose from "mongoose";

const rateLimitSnapshotSchema = new mongoose.Schema(
  {
    resource: {
      type: String,
      enum: ["core", "graphql", "search"],
      default: "core",
      required: true,
      index: true,
    },
    limit: {
      type: Number,
      required: [true, "Rate limit ceiling is required"],
      default: 5000,
    },
    remaining: {
      type: Number,
      required: [true, "Remaining requests is required"],
      default: 5000,
    },
    used: {
      type: Number,
      required: [true, "Used requests is required"],
      default: 0,
    },
    resetAt: {
      type: Date,
      required: [true, "Reset timestamp is required"],
    },
    capturedAt: {
      type: Date,
      default: Date.now,
      required: true,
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

// High-performance query index
rateLimitSnapshotSchema.index({ capturedAt: -1 });

// TTL index to automatically purge snapshots after 7 days (604800 seconds)
rateLimitSnapshotSchema.index(
  { capturedAt: 1 },
  { expireAfterSeconds: 604800 }
);

export const RateLimitSnapshot =
  mongoose.models.RateLimitSnapshot ||
  mongoose.model("RateLimitSnapshot", rateLimitSnapshotSchema);

export default RateLimitSnapshot;
