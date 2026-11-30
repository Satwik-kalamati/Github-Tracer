import { Router } from "express";
import * as webhooksController from "./webhooks.controller.js";
import rateLimit from "express-rate-limit";
import { ApiError } from "../../utils/ApiError.js";

const router = Router();

// Dedicated rate limiter for webhook ingress (up to 120 webhooks/minute)
const webhookRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(new ApiError(429, "Webhook rate limit exceeded. Please throttle webhook deliveries."));
  },
});

// POST /api/webhooks/github - Ingests GitHub App / repository webhooks
router.post(
  "/github",
  webhookRateLimiter,
  webhooksController.handleGitHubWebhook
);

export default router;
