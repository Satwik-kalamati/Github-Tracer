import mongoose from "mongoose";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    logger.info(`MongoDB Atlas connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    logger.error(`MongoDB Atlas connection error: ${error.message}`);
    process.exit(1);
  }
};

mongoose.connection.on("disconnected", () => {
  logger.warn("MongoDB Atlas connection disconnected.");
});

mongoose.connection.on("error", (err) => {
  logger.error(`MongoDB Atlas connection runtime error: ${err.message}`);
});
