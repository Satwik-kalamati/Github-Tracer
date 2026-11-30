import { ApiError } from "../utils/ApiError.js";
import { logger } from "../utils/logger.js";
import { env } from "../config/env.js";

export const errorMiddleware = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    const isZod = error.name === "ZodError";
    const statusCode =
      error.statusCode ||
      (error.name === "ValidationError" || isZod ? 400 : 500);
    const message = isZod
      ? error.errors?.map((e) => e.message).join(", ") || "Validation failed"
      : error.message || "Internal Server Error";
    error = new ApiError(statusCode, message, error.errors || [], err.stack);
  }

  logger.error(error.message, {
    path: req.originalUrl,
    method: req.method,
    statusCode: error.statusCode,
  });

  const response = {
    success: false,
    message: error.message,
    ...(error.errors && error.errors.length > 0 ? { errors: error.errors } : {}),
    ...(env.isDevelopment ? { stack: error.stack } : {}),
  };

  return res.status(error.statusCode).json(response);
};
