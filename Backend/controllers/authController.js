// controllers/authController.js

import asyncHandler from "express-async-handler";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { generateOTP } from "../utils/generateOTP.js";
import sendEmail from "../utils/sendEmail.js";
import {
  getSignupOTPTemplate,
  getWelcomeEmailTemplate,
  getResendOTPTemplate,
  getLoginAlertTemplate,
  getForgotPasswordOTPTemplate,
  getPasswordResetSuccessTemplate,
} from "../utils/emailTemplates.js";

// Helper to generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

// @desc    Register a new user & Send OTP
// @route   POST /api/auth/signup
// @access  Public
export const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Please fill in all fields");
  }

  const userExists = await User.findOne({ email });

  if (userExists) {
    res.status(400);
    throw new Error("User already exists with this email");
  }

  const otp = generateOTP();
  const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins validity

  const user = await User.create({
    name,
    email,
    password,
    verificationOTP: otp,
    verificationOTPExpires: otpExpires,
  });

  if (user) {
    try {
      await sendEmail({
        email: user.email,
        subject: "Account Verification - FocusFlow",
        html: getSignupOTPTemplate(otp),
      });

      res.status(201).json({
        success: true,
        message: "Registration successful! Verification OTP sent to email.",
        email: user.email,
      });
    } catch (error) {
      res.status(500);
      throw new Error("Email could not be sent. Please try again.");
    }
  } else {
    res.status(400);
    throw new Error("Invalid user data");
  }
});


// @desc    Verify Email via OTP
// @route   POST /api/auth/verify-email
// @access  Public
export const verifyEmail = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (user.isEmailVerified) {
    res.status(400);
    throw new Error("Email is already verified");
  }

  if (
    user.verificationOTP !== otp ||
    user.verificationOTPExpires < Date.now()
  ) {
    res.status(400);
    throw new Error("Invalid or expired OTP");
  }

  // ✅ Verify email
  user.isEmailVerified = true;
  user.verificationOTP = null;
  user.verificationOTPExpires = null;

  await user.save();

  // 🔔 1. Create In-App Welcome Notification
  await Notification.create({
    recipient: user._id,
    title: "Welcome to FocusFlow! 🎉",
    message: "Your email has been verified. Your workspace is ready.",
    type: "SYSTEM",
  });

  // 📧 2. Send Welcome Email
  try {
    await sendEmail({
      email: user.email,
      subject: "Welcome to FocusFlow - Account Activated",
      html: getWelcomeEmailTemplate(user.name),
    });
  } catch (error) {
    console.error("Welcome email failed to send:", error);
  }

  // 🔐 3. Generate JWT Token
  const token = generateToken(user._id);

  // ✅ 4. Return user + token
  res.status(200).json({
    success: true,
    message: "Email successfully verified.",
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
    },
  });
});



// @desc    Resend OTP for Verification
// @route   POST /api/auth/resend-otp
// @access  Public
export const resendOTP = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (user.isEmailVerified) {
    res.status(400);
    throw new Error("Account already verified");
  }
 
  const otp = generateOTP();  
  user.verificationOTP = otp;
  user.verificationOTPExpires = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();

  await sendEmail({
    email: user.email,
    subject: "Resend Verification OTP - FocusFlow",
    html: getResendOTPTemplate(otp),
  });

  res.status(200).json({
    success: true,
    message: "New OTP sent to your email.",
  });
});

// @desc    Authenticate User & Get Token
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");

  if (user && (await user.matchPassword(password))) {
    if (!user.isEmailVerified) {
      res.status(401);
      throw new Error("Please verify your email address before logging in.");
    }

    // 🔔 1. Create In-App Login Notification Entry
    await Notification.create({
      recipient: user._id,
      title: "New Login Detected 🔐",
      message: `Account logged in at ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
      type: "AUTH",
    });

    // 📧 2. Send Security Login Email Alert
    try {
      await sendEmail({
        email: user.email,
        subject: "Security Notification: Account Login - FocusFlow",
        html: getLoginAlertTemplate(user.name, new Date().toLocaleString()),
      });
    } catch (error) {
      console.error("Login alert email failed:", error);
    }

    res.json({
      success: true,
      _id: user._id,
      name: user.name,
      email: user.email,
      token: generateToken(user._id),
    });
  } else {
    res.status(401);
    throw new Error("Invalid email or password");
  }
});

// @desc    Forgot Password - Send Reset OTP
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    res.status(404);
    throw new Error("No user found with this email");
  }

  const resetOtp = generateOTP();
  user.resetOTP = resetOtp;
  user.resetOTPExpires = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();

  await sendEmail({
    email: user.email,
    subject: "Password Reset OTP - FocusFlow",
    html: getForgotPasswordOTPTemplate(resetOtp),
  });

  res.status(200).json({
    success: true,
    message: "Password reset OTP sent to email.",
  });
});

// @desc    Verify Reset OTP
// @route   POST /api/auth/verify-reset-otp
// @access  Public
export const verifyResetOTP = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;

  const user = await User.findOne({ email });

  if (!user || user.resetOTP !== otp || user.resetOTPExpires < Date.now()) {
    res.status(400);
    throw new Error("Invalid or expired Reset OTP");
  }

  res.status(200).json({
    success: true,
    message: "OTP verified successfully. You can now reset your password.",
  });
});

// @desc    Reset Password
// @route   POST /api/auth/reset-password
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;

  const user = await User.findOne({ email });

  if (!user || user.resetOTP !== otp || user.resetOTPExpires < Date.now()) {
    res.status(400);
    throw new Error("Invalid or expired Reset OTP");
  }

  user.password = newPassword;
  user.resetOTP = null;
  user.resetOTPExpires = null;
  await user.save();

  // 🔔 1. Create In-App Notification Entry
  await Notification.create({
    recipient: user._id,
    title: "Password Changed 🛡️",
    message: "Your account password was updated successfully.",
    type: "AUTH",
  });

  // 📧 2. Send Password Changed Email Notification
  try {
    await sendEmail({
      email: user.email,
      subject: "Security Update: Password Changed - FocusFlow",
      html: getPasswordResetSuccessTemplate(user.name),
    });
  } catch (error) {
    console.error("Password change notification email failed:", error);
  }

  res.status(200).json({
    success: true,
    message:
      "Password reset successfully. You can now log in with your new password.",
  });
});

// @desc    Get Current Authenticated User Profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.status(200).json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
      createdAt: user.createdAt,
    },
  });
});
