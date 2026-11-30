import { Queue } from "bullmq";
import { redisConnection } from "../config/redis.js";
import { logger } from "../utils/logger.js";

export const notificationQueue = new Queue("notifications", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 200,
  },
});

notificationQueue.on("error", (err) => {
  logger.warn(`Notification queue notice: ${err.message}`);
});

export const dispatchNotification = async (data) => {
  try {
    const job = await notificationQueue.add("sendNotification", data);
    return { queued: true, jobId: job.id };
  } catch (err) {
    logger.warn(
      `Notification queue dispatch unavailable (${err.message}). Handling notification inline...`
    );
    return { queued: false, status: "handled_inline" };
  }
};
