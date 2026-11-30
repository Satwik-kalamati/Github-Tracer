import { Queue } from "bullmq";
import { redisConnection } from "../config/redis.js";
import { logger } from "../utils/logger.js";
import { runInitialSync } from "../jobs/initialSync.job.js";
import { runRepositorySync } from "../jobs/repositorySync.job.js";
import { runReconciliation } from "../jobs/reconciliation.job.js";
import { Student } from "../models/Student.js";

// Instantiate the BullMQ queue
export const githubQueue = new Queue("github-sync", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
    removeOnComplete: 100,
    removeOnFail: 200,
  },
});

githubQueue.on("error", (err) => {
  logger.warn(`GitHub queue connection notice: ${err.message}`);
});

/**
 * Dispatches a student sync job to BullMQ, with direct execution fallback if Redis is unavailable
 */
export const dispatchStudentSync = async (studentId, options = {}) => {
  const mode = options.mode || "incremental";
  try {
    const job = await githubQueue.add("sync-student", {
      studentId,
      mode,
      options,
    });
    logger.info(`Dispatched sync-student job #${job.id} for student ${studentId} (mode: ${mode})`);
    return { queued: true, jobId: job.id };
  } catch (err) {
    logger.warn(
      `Queue dispatch unavailable (${err.message}). Executing sync-student directly in background...`
    );
    runInitialSync(studentId, { ...options, mode }).catch((syncErr) => {
      logger.warn(`Background direct sync notice for student ${studentId}: ${syncErr.message}`);
    });
    return { queued: false, jobId: null };
  }
};

// Alias for backwards compatibility
export const dispatchInitialSync = dispatchStudentSync;

/**
 * Dispatches a repository sync job to BullMQ
 */
export const dispatchRepositorySync = async (repositoryId, options = {}) => {
  try {
    const job = await githubQueue.add("sync-repository", {
      repositoryId,
      mode: options.mode || "incremental",
      options,
    });
    logger.info(`Dispatched sync-repository job #${job.id} for repository ${repositoryId}`);
    return { queued: true, jobId: job.id };
  } catch (err) {
    logger.warn(
      `Queue dispatch unavailable (${err.message}). Executing repository sync directly as fallback...`
    );
    const result = await runRepositorySync(repositoryId, options);
    return { queued: false, directResult: result };
  }
};

/**
 * Dispatches a cohort sync job across department and/or batch
 */
export const dispatchCohortSync = async ({ department, batch } = {}) => {
  try {
    const job = await githubQueue.add("sync-cohort", { department, batch });
    logger.info(`Dispatched sync-cohort job #${job.id} for department=${department || "all"}, batch=${batch || "all"}`);
    return { queued: true, jobId: job.id };
  } catch (err) {
    logger.warn(`Queue dispatch unavailable (${err.message}). Executing cohort sync in background...`);
    const query = { status: "active", deletedAt: null };
    if (department && department !== "all") query.department = department;
    if (batch && batch !== "all") query.batch = batch;

    Student.find(query).select("_id").then(async (students) => {
      logger.info(`Directly executing cohort sync for ${students.length} students`);
      for (const s of students) {
        try {
          await runInitialSync(s._id, { mode: "manual" });
        } catch (sErr) {
          logger.warn(`Cohort direct sync failed for ${s._id}: ${sErr.message}`);
        }
      }
    }).catch((qErr) => {
      logger.error(`Failed to query cohort students for sync: ${qErr.message}`);
    });

    return { queued: false, jobId: null };
  }
};

/**
 * Dispatches reconciliation job
 */
export const dispatchReconciliation = async () => {
  try {
    const job = await githubQueue.add("reconciliation", {});
    logger.info(`Dispatched reconciliation job #${job.id}`);
    return { queued: true, jobId: job.id };
  } catch (err) {
    logger.warn(
      `Queue dispatch unavailable (${err.message}). Executing reconciliation directly as fallback...`
    );
    const result = await runReconciliation();
    return { queued: false, directResult: result };
  }
};

/**
 * Configures repeatable scheduled jobs (hourly sync and daily metrics)
 */
export const setupRecurringSync = async () => {
  try {
    // Scheduled hourly sync
    await githubQueue.add(
      "scheduled-hourly-sync",
      {},
      {
        repeat: {
          every: 60 * 60 * 1000, // every 60 minutes
        },
        jobId: "scheduled-hourly-sync-job",
      }
    );
    logger.info("Configured repeatable hourly sync job in BullMQ (every 60 min)");

    // Scheduled daily metrics at midnight UTC
    await githubQueue.add(
      "scheduled-daily-metrics",
      {},
      {
        repeat: {
          pattern: "0 0 * * *", // midnight UTC
        },
        jobId: "scheduled-daily-metrics-job",
      }
    );
    logger.info("Configured repeatable daily metrics job in BullMQ (midnight UTC)");
  } catch (err) {
    logger.warn(`Failed to schedule repeatable BullMQ sync jobs: ${err.message}`);
  }
};
