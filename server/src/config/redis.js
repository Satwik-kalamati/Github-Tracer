import { Redis } from "ioredis";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

// Connection options configured for BullMQ
export const redisConnectionOptions = {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  lazyConnect: true,
  retryStrategy(times) {
    // Reconnection backoff capped at 5s
    return Math.min(times * 500, 5000);
  },
};

const parsedUrl = new URL(env.REDIS_URL);

export const redisConnection = {
  host: parsedUrl.hostname || "127.0.0.1",
  port: parseInt(parsedUrl.port || "6379", 10),
  password: parsedUrl.password || undefined,
  ...redisConnectionOptions,
};

let redisClient = null;

export const getRedisClient = () => {
  if (!redisClient) {
    redisClient = new Redis(env.REDIS_URL, redisConnectionOptions);

    redisClient.on("connect", () => {
      logger.info("Connected to Redis instance for queues and caching.");
    });

    redisClient.on("error", (err) => {
      logger.warn(`Redis client notification: ${err.message}`);
    });
  }
  return redisClient;
};
