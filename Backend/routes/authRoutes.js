import express from "express";
import {
  signup,
  verifyEmail,
  resendOTP,
  login,
  forgotPassword,
  verifyResetOTP,
  resetPassword,
  getMe,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  ipSpamLimiter,
  emailLimiter,
  loginLimiter,
  authApiLimiter,
} from "../middleware/rateLimiter.js";

const router = express.Router();

// 1. General Guard: Har Auth route par baseline rate limit (Max 20 req / 15 min)
router.use(authApiLimiter);

// Public Routes
router.post("/signup", signup);
router.post("/verify-email", verifyEmail);

// 🔒 Dual Guard (IP + Email): Pehle Device/IP check hoga, phir target Email Address
router.post("/resend-otp", ipSpamLimiter, emailLimiter, resendOTP);
router.post("/forgot-password", ipSpamLimiter, emailLimiter, forgotPassword);

// 🔒 Login Guard: Email & Password brute-force attempts ko rokne ke liye
router.post("/login", loginLimiter, login);

router.post("/verify-reset-otp", verifyResetOTP);
router.post("/reset-password", resetPassword);

// Protected Endpoint
router.get("/me", protect, getMe);

export default router;