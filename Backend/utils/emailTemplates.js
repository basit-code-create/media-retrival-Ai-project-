// utils/emailTemplates.js

export const getSignupOTPTemplate = (otp) => `
  <div style="background-color: #0f172a; padding: 32px; font-family: sans-serif; color: #f8fafc; border-radius: 16px; max-width: 500px; margin: 0 auto;">
    <h2 style="color: #9333ea; margin-bottom: 8px;">Welcome to AI Media Search 👋</h2>
    <p style="color: #94a3b8; font-size: 14px; margin-bottom: 24px;">Verify your email address to unlock your intelligent visual workspace.</p>
    
    <div style="background-color: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
      <span style="font-size: 12px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Your OTP Code</span>
      <div style="font-size: 32px; font-weight: bold; color: #c084fc; letter-spacing: 6px; margin-top: 8px;">${otp}</div>
    </div>

    <p style="color: #64748b; font-size: 12px; margin: 0;">This code will expire in 10 minutes. If you did not request this, please ignore this email.</p>
  </div>
`;

export const getWelcomeEmailTemplate = (userName) => `
  <div style="background-color: #0f172a; padding: 32px; font-family: sans-serif; color: #f8fafc; border-radius: 16px; max-width: 500px; margin: 0 auto;">
    <h2 style="color: #10b981; margin-bottom: 8px;">Email Verified! 🎉</h2>
    <p style="color: #94a3b8; font-size: 14px; margin-bottom: 16px;">Hi <strong>${userName}</strong>,</p>
    <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6;">Your email address has been successfully verified. Your AI Media Search workspace is now fully initialized and ready to index and search your images.</p>
  </div>
`;

export const getResendOTPTemplate = (otp) => `
  <div style="background-color: #0f172a; padding: 32px; font-family: sans-serif; color: #f8fafc; border-radius: 16px; max-width: 500px; margin: 0 auto;">
    <h2 style="color: #9333ea; margin-bottom: 8px;">New Verification Code 🔑</h2>
    <p style="color: #94a3b8; font-size: 14px; margin-bottom: 24px;">Here is your new OTP code for AI Media Search verification.</p>
    
    <div style="background-color: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
      <span style="font-size: 12px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Your OTP Code</span>
      <div style="font-size: 32px; font-weight: bold; color: #c084fc; letter-spacing: 6px; margin-top: 8px;">${otp}</div>
    </div>

    <p style="color: #64748b; font-size: 12px; margin: 0;">This code will expire in 10 minutes.</p>
  </div>
`;

export const getLoginAlertTemplate = (userName, loginTime) => `
  <div style="background-color: #0f172a; padding: 32px; font-family: sans-serif; color: #f8fafc; border-radius: 16px; max-width: 500px; margin: 0 auto;">
    <h2 style="color: #c084fc; margin-bottom: 8px;">New Login Detected 🔐</h2>
    <p style="color: #cbd5e1; font-size: 14px;">Hi <strong>${userName}</strong>,</p>
    <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">Your AI Media Search account was accessed on <strong>${loginTime}</strong>.</p>
    <p style="color: #64748b; font-size: 12px; margin-top: 20px;">If this was not you, please secure your account and reset your password immediately.</p>
  </div>
`;

export const getForgotPasswordOTPTemplate = (resetOtp) => `
  <div style="background-color: #0f172a; padding: 32px; font-family: sans-serif; color: #f8fafc; border-radius: 16px; max-width: 500px; margin: 0 auto;">
    <h2 style="color: #f43f5e; margin-bottom: 8px;">Password Reset Request 🔐</h2>
    <p style="color: #94a3b8; font-size: 14px; margin-bottom: 24px;">Use the security code below to reset your password.</p>
    
    <div style="background-color: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
      <span style="font-size: 12px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Reset OTP Code</span>
      <div style="font-size: 32px; font-weight: bold; color: #f43f5e; letter-spacing: 6px; margin-top: 8px;">${resetOtp}</div>
    </div>

    <p style="color: #64748b; font-size: 12px; margin: 0;">This code will expire in 10 minutes.</p>
  </div>
`;

export const getPasswordResetSuccessTemplate = (userName) => `
  <div style="background-color: #0f172a; padding: 32px; font-family: sans-serif; color: #f8fafc; border-radius: 16px; max-width: 500px; margin: 0 auto;">
    <h2 style="color: #10b981; margin-bottom: 8px;">Password Updated 🛡️</h2>
    <p style="color: #cbd5e1; font-size: 14px;">Hi <strong>${userName}</strong>,</p>
    <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">Your account password has been successfully updated. You can now log back into your AI Media Search workspace.</p>
  </div>
`;
