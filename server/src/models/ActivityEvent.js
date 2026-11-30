import mongoose from "mongoose";

const activityEventSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["commit", "pull_request", "issue", "review"],
      required: [true, "Activity event type is required"],
      index: true,
    },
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
    refId: {
      type: String,
      default: "",
      trim: true,
    },
    title: {
      type: String,
      required: [true, "Activity title is required"],
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    url: {
      type: String,
      default: "",
    },
    occurredAt: {
      type: Date,
      required: [true, "Event occurrence date is required"],
      index: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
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

// High-performance indexes for feeds and cohort analytics
activityEventSchema.index({ occurredAt: -1 });
activityEventSchema.index({ student: 1, occurredAt: -1 });
activityEventSchema.index({ repository: 1, type: 1 });
activityEventSchema.index({ type: 1, occurredAt: -1 });

export const ActivityEvent =
  mongoose.models.ActivityEvent ||
  mongoose.model("ActivityEvent", activityEventSchema);

export default ActivityEvent;
