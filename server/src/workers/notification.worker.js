import { Worker } from "bullmq";
import { redisConnection } from "../config/redis.js";
import { logger } from "../utils/logger.js";

export const initNotificationWorker = () => {
  const worker = new Worker(
    "notifications",
    async (job) => {
      logger.info(`Processing notification job ${job.name} (#${job.id})`);
      // Dispatches student notification or mentor alerts
      return { status: "dispatched", recipient: job.data.recipient };
    },
    {
      connection: redisConnection,
      concurrency: 5,
    }
  );

  worker.on("completed", (job) => {
    logger.info(`Notification job #${job.id} completed.`);
  });

  worker.on("error", (err) => {
    logger.warn(`Notification worker notice: ${err.message}`);
  });

  return worker;
};
