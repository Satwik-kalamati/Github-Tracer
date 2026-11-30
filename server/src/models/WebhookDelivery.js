import mongoose from "mongoose";

const webhookDeliverySchema = new mongoose.Schema(
  {
    deliveryId: {
      type: String,
      required: [true, "Delivery ID is required"],
      unique: true,
      index: true,
    },
    event: {
      type: String,
      required: [true, "GitHub event type is required"],
      index: true,
    },
    sender: {
      type: String,
      default: "",
    },
    repositoryName: {
      type: String,
      default: "",
      index: true,
    },
    status: {
      type: String,
      enum: ["received", "processing", "completed", "failed", "ignored"],
      default: "received",
      index: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    errorMessage: {
      type: String,
      default: null,
    },
    processedAt: {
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

webhookDeliverySchema.index({ event: 1, createdAt: -1 });

export const WebhookDelivery =
  mongoose.models.WebhookDelivery ||
  mongoose.model("WebhookDelivery", webhookDeliverySchema);
