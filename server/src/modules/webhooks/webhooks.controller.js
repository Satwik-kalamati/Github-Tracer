import { webhooksService } from "./webhooks.service.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { logger } from "../../utils/logger.js";

export const handleGitHubWebhook = asyncHandler(async (req, res) => {
  const deliveryId = req.headers["x-github-delivery"];
  const event = req.headers["x-github-event"];
  const signature = req.headers["x-hub-signature-256"];

  if (!deliveryId || !event) {
    return res.status(400).json({
      success: false,
      message:
        "Missing required GitHub webhook headers (x-github-delivery, x-github-event).",
    });
  }

  // 1. Timing-safe verification before acknowledging delivery
  const isValid = webhooksService.verifySignature(req.rawBody, signature);
  if (!isValid) {
    return res.status(401).json({
      success: false,
      message: "Invalid GitHub webhook signature.",
    });
  }

  // 2. Acknowledge GitHub with 202 Accepted immediately
  res.status(202).json({
    success: true,
    message: "Webhook accepted",
    deliveryId,
  });

  // 3. Process payload asynchronously
  webhooksService
    .processWebhook({
      deliveryId,
      event,
      rawBody: req.rawBody,
      signature,
      payload: req.body,
      verified: true,
    })
    .catch((err) => {
      logger.error(
        `Async webhook processing failed for delivery ${deliveryId}: ${err.message}`
      );
    });
});
