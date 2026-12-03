// middleware/rateLimiter.js
import rateLimit, { ipKeyGenerator } from "express-rate-limit";

// 🛡️ 1. IP Spam Limiter: Agar koi EMAIL BADAL BADAL KAR spam kare
export const ipSpamLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 Minutes
  max: 5, // Ek Device/IP se 15 minute mein max 5 OTP requests
  message: {
    success: false,
    message:
      "Too many requests from this device/IP. Please try again after 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// 📧 2. Email Limiter: Agar koi VPN/IP BADAL BADAL KAR ek hi target email par attack kare
export const emailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 Minutes
  max: 3, // Ek specific email account par 15 minute mein max 3 OTP requests
  keyGenerator: (req) => {
    if (req.body.email) {
      return req.body.email.toLowerCase().trim();
    }
    // Fallback using safe ipKeyGenerator for IPv6 support
    return ipKeyGenerator(req);
  },
  message: {
    success: false,
    message:
      "Too many requests for this email account. Please try again after 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// 🔐 3. Login Limiter: Brute-Force Password Guessing Attacks ko rokne ke liye
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 Minutes
  max: 5, // Max 5 login attempts per email
  keyGenerator: (req) => {
    if (req.body.email) {
      return req.body.email.toLowerCase().trim();
    }
    // Fallback using safe ipKeyGenerator for IPv6 support
    return ipKeyGenerator(req);
  },
  message: {
    success: false,
    message:
      "Too many failed login attempts for this account. Please try again after 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// 🌐 4. General Auth Guard: General bot traffic aur server overload roke ga
export const authApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 Minutes
  max: 20, // Poore auth route par max 20 requests per IP
  message: {
    success: false,
    message: "Too many requests from this IP. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});
