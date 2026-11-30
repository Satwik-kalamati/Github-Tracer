import { env } from "./config/env.js";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import mongoose from "mongoose";
import { logger } from "./utils/logger.js";
import { initGitHubWorker } from "./workers/github.worker.js";
import { initNotificationWorker } from "./workers/notification.worker.js";
import { setupRecurringSync } from "./queues/github.queue.js";

const startServer = async () => {
  try {
    // 1. Establish database connection before accepting traffic
    await connectDB();

    // 2. Initialize background workers (BullMQ)
    let githubWorker = null;
    let notificationWorker = null;
    try {
      githubWorker = initGitHubWorker();
      notificationWorker = initNotificationWorker();
      await setupRecurringSync();
    } catch (workerErr) {
      logger.warn(`Worker initialization notice: ${workerErr.message}`);
    }

    // 3. Start HTTP server
    const server = app.listen(env.PORT, () => {
      logger.info(
        `Server running on port ${env.PORT} in ${env.NODE_ENV} mode`
      );
    });

    // 4. Graceful shutdown handler
    const gracefulShutdown = async (signal) => {
      logger.info(`Received ${signal}. Initiating graceful shutdown...`);

      if (githubWorker) await githubWorker.close().catch(() => {});
      if (notificationWorker) await notificationWorker.close().catch(() => {});

      server.close(async () => {
        logger.info("HTTP server closed.");
        try {
          await mongoose.connection.close(false);
          logger.info("MongoDB Atlas connection closed successfully.");
          process.exit(0);
        } catch (err) {
          logger.error(`Error during MongoDB disconnection: ${err.message}`);
          process.exit(1);
        }
      });

      // Force shutdown if taking longer than 10 seconds
      setTimeout(() => {
        logger.error(
          "Graceful shutdown timeout exceeded. Forcefully exiting."
        );
        process.exit(1);
      }, 10000).unref();
    };

    process.on("SIGINT", () => gracefulShutdown("SIGINT"));
    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

startServer();
