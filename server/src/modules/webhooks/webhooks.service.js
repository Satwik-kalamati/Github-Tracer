import crypto from "crypto";
import { WebhookDelivery } from "../../models/WebhookDelivery.js";
import { Repository } from "../../models/Repository.js";
import { Commit } from "../../models/Commit.js";
import { Contribution } from "../../models/Contribution.js";
import { GithubAccount } from "../../models/GithubAccount.js";
import { dispatchRepositorySync } from "../../queues/github.queue.js";
import { calculateContributionLevel } from "../github/github.sync.js";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { logger } from "../../utils/logger.js";

export class WebhooksService {
  /**
   * Validates GitHub's HMAC SHA-256 signature against the raw body buffer
   */
  verifySignature(rawBody, signatureHeader) {
    if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
      return false;
    }

    const secret = env.GITHUB_WEBHOOK_SECRET;
    if (!secret) {
      throw new ApiError(500, "GITHUB_WEBHOOK_SECRET is not configured.");
    }

    const signature = signatureHeader.replace("sha256=", "");
    const hmac = crypto.createHmac("sha256", secret);
    const digest = hmac.update(rawBody || "").digest("hex");

    try {
      const signatureBuffer = Buffer.from(signature, "hex");
      const digestBuffer = Buffer.from(digest, "hex");

      if (signatureBuffer.length !== digestBuffer.length) {
        return false;
      }

      return crypto.timingSafeEqual(signatureBuffer, digestBuffer);
    } catch {
      return false;
    }
  }

  /**
   * Processes incoming GitHub webhook payload with idempotency and event routing
   */
  async processWebhook({ deliveryId, event, rawBody, signature, payload, verified = false }) {
    // 1. Signature Verification if not already verified
    if (!verified) {
      const isValid = this.verifySignature(rawBody, signature);
      if (!isValid) {
        throw new ApiError(401, "Invalid GitHub webhook signature.");
      }
    }

    // 2. Idempotency Check via WebhookDelivery model
    const existingDelivery = await WebhookDelivery.findOne({ deliveryId });
    if (existingDelivery) {
      if (
        existingDelivery.status === "completed" ||
        existingDelivery.status === "processing"
      ) {
        logger.info(
          `Idempotent duplicate webhook received (Delivery: ${deliveryId}). Ignoring duplicate execution.`
        );
        return {
          idempotent: true,
          message: "Webhook already received and processed",
          deliveryId,
        };
      }
    }

    const repositoryName = payload?.repository?.full_name || "";
    const sender = payload?.sender?.login || "";

    // 3. Record Delivery
    const delivery = await WebhookDelivery.findOneAndUpdate(
      { deliveryId },
      {
        deliveryId,
        event,
        sender,
        repositoryName,
        status: "processing",
        payload,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    try {
      let eventResult = null;

      // 4. Event Routing
      switch (event) {
        case "ping":
          eventResult = { message: "PONG - Webhook endpoint active" };
          break;

        case "push": {
          const githubRepoId = String(payload?.repository?.id);
          const repository = await Repository.findOne({ githubRepoId });

          if (repository && repository.isTracking) {
            const branch = payload?.ref
              ? payload.ref.replace("refs/heads/", "")
              : repository.defaultBranch;

            // Ingest new commits from push payload
            const commits = Array.isArray(payload?.commits) ? payload.commits : [];
            let ingestedCommits = 0;

            for (const c of commits) {
              const commitDate = c.timestamp ? new Date(c.timestamp) : new Date();
              const dateKey = commitDate.toISOString().slice(0, 10);

              await Commit.findOneAndUpdate(
                { sha: c.id },
                {
                  $set: {
                    studentId: repository.studentId,
                    repositoryId: repository._id,
                    githubAccountId: repository.githubAccountId,
                    sha: c.id,
                    message: c.message || "",
                    author: {
                      name: c.author?.name || sender,
                      email: c.author?.email || "",
                      date: commitDate,
                    },
                    committedDate: commitDate,
                    branch,
                    url: c.url,
                  },
                },
                { upsert: true, new: true, setDefaultsOnInsert: true }
              );

              // Increment daily contribution count
              let contrib = await Contribution.findOne({
                studentId: repository.studentId,
                dateString: dateKey,
              });

              if (!contrib) {
                contrib = new Contribution({
                  studentId: repository.studentId,
                  githubAccountId: repository.githubAccountId,
                  date: new Date(dateKey),
                  dateString: dateKey,
                  commitCount: 1,
                  totalContributions: 1,
                  level: calculateContributionLevel(1),
                });
              } else {
                contrib.commitCount = (contrib.commitCount || 0) + 1;
                contrib.totalContributions = (contrib.totalContributions || 0) + 1;
                contrib.level = calculateContributionLevel(contrib.totalContributions);
              }
              await contrib.save();

              ingestedCommits++;
            }

            // Dispatch background repository sync for push
            await dispatchRepositorySync(repository._id, {
              branch,
              sha: payload.after,
            }).catch(() => {});

            eventResult = {
              action: "repository_push_processed",
              repository: repository.fullName,
              commitsIngested: ingestedCommits,
            };
          } else {
            eventResult = {
              action: "skipped",
              reason: repository ? "Repository not tracked" : "Repository not registered",
            };
          }
          break;
        }

        case "pull_request": {
          const action = payload.action;
          const githubRepoId = String(payload?.repository?.id);
          const repository = await Repository.findOne({ githubRepoId });

          if (repository && (action === "opened" || action === "closed")) {
            const prDate = new Date();
            const dateKey = prDate.toISOString().slice(0, 10);

            const contrib = await Contribution.findOneAndUpdate(
              { studentId: repository.studentId, date: dateKey },
              {
                $inc: {
                  pullRequestCount: 1,
                  totalContributions: 1,
                },
                $setOnInsert: {
                  commitCount: 0,
                  issueCount: 0,
                  reviewCount: 0,
                },
              },
              { upsert: true, new: true }
            );

            contrib.level = calculateContributionLevel(contrib.totalContributions);
            await contrib.save();

            eventResult = { action: "pull_request_tracked", prAction: action };
          } else {
            eventResult = { action: "pull_request_ignored", prAction: action };
          }
          break;
        }

        case "repository": {
          const action = payload.action;
          const githubRepoId = String(payload?.repository?.id);

          if (action === "deleted") {
            await Repository.deleteOne({ githubRepoId });
            eventResult = { action: "repository_deleted", githubRepoId };
          } else if (action === "renamed") {
            await Repository.findOneAndUpdate(
              { githubRepoId },
              {
                name: payload.repository.name,
                fullName: payload.repository.full_name,
                htmlUrl: payload.repository.html_url,
              }
            );
            eventResult = { action: "repository_renamed" };
          } else if (action === "publicized") {
            await Repository.findOneAndUpdate(
              { githubRepoId },
              { visibility: "public", isPrivate: false }
            );
            eventResult = { action: "repository_publicized" };
          } else if (action === "privatized") {
            await Repository.findOneAndUpdate(
              { githubRepoId },
              { visibility: "private", isPrivate: true, isTracking: false }
            );
            eventResult = { action: "repository_privatized" };
          }
          break;
        }

        case "installation": {
          const action = payload.action;
          const installationId = String(payload.installation?.id || "");
          const senderId = String(payload.sender?.id || "");

          if (action === "created" && installationId && senderId) {
            await GithubAccount.findOneAndUpdate(
              { githubId: senderId },
              { installationId }
            );
            eventResult = { action: "installation_linked", installationId };
          } else if (action === "deleted" && installationId) {
            await GithubAccount.findOneAndUpdate(
              { installationId },
              { $unset: { installationId: 1 } }
            );
            eventResult = { action: "installation_unlinked", installationId };
          }
          break;
        }

        case "star": {
          const githubRepoId = String(payload?.repository?.id);
          await Repository.findOneAndUpdate(
            { githubRepoId },
            { stargazersCount: payload?.repository?.stargazers_count || 0 }
          );
          eventResult = { action: "stars_updated" };
          break;
        }

        default:
          eventResult = { action: "ignored_unhandled_event", event };
          break;
      }

      // 5. Mark Delivery as Completed
      delivery.status = "completed";
      delivery.processedAt = new Date();
      await delivery.save();

      return {
        idempotent: false,
        deliveryId,
        event,
        result: eventResult,
      };
    } catch (error) {
      delivery.status = "failed";
      delivery.errorMessage = error.message;
      await delivery.save();
      logger.error(`Webhook processing error for delivery ${deliveryId}: ${error.message}`);
      throw error;
    }
  }
}

export const webhooksService = new WebhooksService();
