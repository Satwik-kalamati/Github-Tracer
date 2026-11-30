import { Router } from "express";
import * as authController from "./auth.controller.js";
import { authMiddleware } from "../../middleware/auth.middleware.js";
import { authRateLimiter, staffLoginRateLimiter } from "../../middleware/rateLimit.middleware.js";
import { ApiError } from "../../utils/ApiError.js";

const router = Router();

// 1. GitHub OAuth initiation & callback (for student claim flow)
router.get("/github", authRateLimiter, authController.githubAuth);
router.get("/github/callback", authRateLimiter, authController.githubCallback);

// 2. Staff Authentication (Admin / Faculty)
router.post(
  "/staff/login",
  staffLoginRateLimiter,
  authController.staffLogin
);

router.post(
  "/login",
  staffLoginRateLimiter,
  authController.login
);

// 3. Public student registration is disabled in admin-managed flow
router.post("/register", (req, res, next) => {
  next(
    new ApiError(
      403,
      "Student self-registration is disabled. Students must be enrolled by a department administrator."
    )
  );
});

// 4. Session management & user profile
router.post("/change-password", authMiddleware, authController.changePassword);
router.get("/me", authMiddleware, authController.getMe);
router.post("/logout", authController.logout);
router.post("/disconnect", authMiddleware, authController.disconnect);

export default router;
