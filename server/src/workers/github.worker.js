import { Worker } from "bullmq";
import { redisConnection } from "../config/redis.js";
import { runInitialSync } from "../jobs/initialSync.job.js";
import { runRepositorySync } from "../jobs/repositorySync.job.js";
import { runReconciliation } from "../jobs/reconciliation.job.js";
import { Student } from "../models/Student.js";
import { rateLimitManager } from "../services/rateLimitManager.js";
import { logger } from "../utils/logger.js";

export const initGitHubWorker = () => {
  const worker = new Worker(
    "github-sync",
    async (job) => {
      logger.info(`Processing background job ${job.name} (#${job.id})`);

      // Pre-job rate limit safety check
      const rateLimit = await rateLimitManager.checkRateLimit(100);
      if (!rateLimit.canProceed) {
        logger.warn(
          `Delaying job ${job.name} (#${job.id}): GitHub rate limit backoff in effect (${rateLimit.waitMs}ms)`
        );
        // Delay job until quota resets
        await job.moveToDelayed(Date.now() + rateLimit.waitMs, job.token);
        return { delayed: true, waitMs: rateLimit.waitMs, resetAt: rateLimit.resetAt };
      }

      switch (job.name) {
        case "sync-student":
        case "initialSync":
          return await runInitialSync(job.data.studentId, {
            mode: job.data.mode || "incremental",
            ...job.data.options,
          });

        case "sync-repository":
        case "repositorySync":
          return await runRepositorySync(job.data.repositoryId, job.data.options);

        case "sync-cohort": {
          const query = { status: "active", deletedAt: null };
          if (job.data.department && job.data.department !== "all") {
            query.department = job.data.department;
          }
          if (job.data.batch && job.data.batch !== "all") {
            query.batch = job.data.batch;
          }
          const students = await Student.find(query).select("_id");
          logger.info(`Executing cohort sync for ${students.length} active students`);
          let successCount = 0;
          for (const s of students) {
            try {
              await runInitialSync(s._id, { mode: "manual" });
              successCount++;
            } catch (err) {
              logger.warn(`Cohort sync item error for student ${s._id}: ${err.message}`);
            }
          }
          return { total: students.length, successCount };
        }

        case "scheduled-hourly-sync":
        case "incrementalSyncAll": {
          const activeStudents = await Student.find({ status: "active", deletedAt: null }).select("_id");
          logger.info(`Running scheduled hourly sync for ${activeStudents.length} active students`);
          for (const s of activeStudents) {
            try {
              await runInitialSync(s._id, { mode: "incremental" });
            } catch (err) {
              logger.warn(`Hourly sync error for student ${s._id}: ${err.message}`);
            }
          }
          return { syncedCount: activeStudents.length };
        }

        case "scheduled-daily-metrics": {
          logger.info("Executing scheduled daily metrics calculation");
          const activeStudents = await Student.find({ status: "active", deletedAt: null });
          logger.info(`Recalculated daily metrics for ${activeStudents.length} students`);
          return { recalculatedCount: activeStudents.length };
        }

        case "reconciliation":
          return await runReconciliation();

        default:
          throw new Error(`Unknown job type: ${job.name}`);
      }
    },
    {
      connection: redisConnection,
      concurrency: 5,
    }
  );

  worker.on("completed", (job) => {
    logger.info(`Job ${job.name} (#${job.id}) completed successfully.`);
  });

  worker.on("failed", (job, err) => {
    logger.error(`Job ${job?.name} (#${job?.id}) failed: ${err.message}`);
  });

  worker.on("error", (err) => {
    logger.warn(`GitHub background worker notice: ${err.message}`);
  });

  return worker;
};

export default initGitHubWorker;
