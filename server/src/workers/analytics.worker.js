import { Worker } from "bullmq";
import { redisConnection } from "../config/redis.js";
import { logger } from "../utils/logger.js";

export const initAnalyticsWorker = () => {
  const worker = new Worker(
    "analytics-processing",
    async (job) => {
      logger.info(`Processing analytics job ${job.name} (#${job.id})`);
      // Placeholder for Step 7: aggregates contributions and compute streaks
      return { status: "processed", jobName: job.name };
    },
    {
      connection: redisConnection,
      concurrency: 3,
    }
  );

  worker.on("completed", (job) => {
    logger.info(`Analytics job ${job.name} (#${job.id}) completed.`);
  });

  worker.on("error", (err) => {
    logger.warn(`Analytics worker notice: ${err.message}`);
  });

  return worker;
};
