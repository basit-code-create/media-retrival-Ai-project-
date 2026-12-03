"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { resetPasswordApi } from "@/lib/services/auth";

import {
  Lock,
  CheckCircle2,
  ShieldCheck,
  Key,
  AlertCircle,
  ArrowLeft,
  XCircle,
  Eye,
  EyeOff,
  ListTodo,
} from "lucide-react";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // =========================================================
  // GET EMAIL FROM URL
  // =========================================================

  const email = searchParams.get("email") || "";

  // =========================================================
  // STATES
  // =========================================================

  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // =========================================================
  // PASSWORD RULES
  // SAME AS SIGNUP
  // =========================================================

  const passwordRules = [
    {
      label: "At least 8 characters",
      test: (password) => password.length >= 8,
    },
    {
      label: "Contains uppercase letter",
      test: (password) => /[A-Z]/.test(password),
    },
    {
      label: "Contains lowercase letter",
      test: (password) => /[a-z]/.test(password),
    },
    {
      label: "Contains a number",
      test: (password) => /[0-9]/.test(password),
    },
    {
      label: "Contains special character (@$!%*?&)",
      test: (password) => /[@$!%*?&]/.test(password),
    },
  ];

  // =========================================================
  // PASSWORD RULE COUNT
  // =========================================================

  const passedRulesCount = passwordRules.filter((rule) =>
    rule.test(newPassword),
  ).length;

  const allPasswordRulesPassed = passedRulesCount === passwordRules.length;

  // =========================================================
  // PASSWORD STRENGTH
  // =========================================================

  const getStrengthMeta = () => {
    if (newPassword.length === 0) {
      return {
        label: "",
        color: "bg-slate-200",
        width: "w-0",
      };
    }

    if (passedRulesCount <= 2) {
      return {
        label: "Weak",
        color: "bg-red-500",
        width: "w-1/3",
      };
    }

    if (passedRulesCount <= 4) {
      return {
        label: "Medium",
        color: "bg-amber-500",
        width: "w-2/3",
      };
    }

    return {
      label: "Strong",
      color: "bg-emerald-500",
      width: "w-full",
    };
  };

  const strengthMeta = getStrengthMeta();

  // =========================================================
  // PASSWORD MATCH
  // =========================================================

  const passwordsMatch =
    newPassword.length > 0 &&
    confirmPassword.length > 0 &&
    newPassword === confirmPassword;

  const passwordsDoNotMatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  // =========================================================
  // PASSWORD CHANGE
  // =========================================================

  const handlePasswordChange = (e) => {
    setNewPassword(e.target.value);

    if (error) {
      setError("");
    }
  };

  // =========================================================
  // CONFIRM PASSWORD CHANGE
  // =========================================================

  const handleConfirmPasswordChange = (e) => {
    setConfirmPassword(e.target.value);

    if (error) {
      setError("");
    }
  };

  // =========================================================
  // OTP CHANGE
  // =========================================================

  const handleOtpChange = (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);

    setOtp(value);

    if (error) {
      setError("");
    }
  };

  // =========================================================
  // RESET PASSWORD
  // =========================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    // =======================================================
    // EMAIL VALIDATION
    // =======================================================

    if (!email) {
      setError("Email is missing. Please go back and request a new reset OTP.");
      return;
    }

    // =======================================================
    // OTP VALIDATION
    // =======================================================

    if (!otp) {
      setError("Please enter the OTP code.");
      return;
    }

    if (otp.length !== 6) {
      setError("Please enter a valid 6-digit OTP code.");
      return;
    }

    // =======================================================
    // PASSWORD EMPTY
    // =======================================================

    if (!newPassword) {
      setError("Please enter a new password.");
      return;
    }

    // =======================================================
    // PASSWORD RULES
    // =======================================================

    if (!allPasswordRulesPassed) {
      setError("Please ensure your password meets all safety standards below.");
      return;
    }

    // =======================================================
    // CONFIRM PASSWORD
    // =======================================================

    if (!confirmPassword) {
      setError("Please confirm your new password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    // =======================================================
    // API REQUEST
    // =======================================================

    setLoading(true);

    try {
      await resetPasswordApi({
        email,
        otp,
        newPassword,
      });

      setSuccess(true);

      // Redirect to login
      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#f3f0f7] flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden font-sans select-none">
      {/* =========================================================
          BACKGROUND WITH UNIQUE 3D GEOMETRIC ANIMATIONS
      ========================================================== */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Soft Pastel Mesh Background */}
        <div
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(circle at 80% 20%, rgba(220, 235, 255, 0.95) 0%, transparent 50%),
              radial-gradient(circle at 20% 80%, rgba(240, 220, 255, 0.9) 0%, transparent 50%),
              radial-gradient(circle at 50% 30%, rgba(255, 225, 235, 0.8) 0%, transparent 45%),
              linear-gradient(135deg, #f5f2fa 0%, #eae5f7 100%)
            `,
          }}
        />

        {/* 3D Shape 1: Top-Left Floating Torus / Doughnut */}
        <div
          className="absolute -top-10 -left-10 w-[240px] sm:w-[280px] h-[240px] sm:h-[280px] rounded-full border-[38px] border-purple-200/60 animate-spin"
          style={{
            animationDuration: "22s",
            boxShadow:
              "0 25px 50px rgba(135, 95, 215, 0.15), inset 0 10px 20px rgba(255, 255, 255, 0.8)",
            background: "transparent",
            backdropFilter: "blur(4px)",
          }}
        />

        {/* 3D Shape 2: Bottom-Right Rotating Pastel Capsule */}
        <div
          className="absolute bottom-[8%] right-[8%] w-[120px] sm:w-[150px] h-[240px] sm:h-[300px] rounded-[70px] animate-pulse"
          style={{
            animationDuration: "7s",
            transform: "rotate(-25deg)",
            background:
              "linear-gradient(145deg, #ffffff 0%, #e6d3fd 40%, #c09ef7 85%, #9d73e8 100%)",
            boxShadow:
              "0 30px 60px -10px rgba(115, 75, 195, 0.25), inset 0 -12px 24px rgba(100, 55, 180, 0.3)",
          }}
        />

        {/* 3D Shape 3: Floating Diamond / Octahedron (Top-Right) */}
        <div
          className="absolute top-[18%] right-[15%] w-[80px] sm:w-[110px] h-[80px] sm:h-[110px] rounded-3xl animate-bounce"
          style={{
            animationDuration: "7s",
            transform: "rotate(45deg)",
            background:
              "radial-gradient(circle at 30% 30%, #ffffff 0%, #ffdced 50%, #f3a9d2 85%, #d978b2 100%)",
            boxShadow:
              "0 20px 40px rgba(215, 100, 160, 0.2), inset 0 -8px 16px rgba(180, 70, 130, 0.25)",
          }}
        />

        {/* Subtle Horizontal Floating Orb */}
        <div
          className="absolute bottom-[22%] left-[12%] w-[100px] sm:w-[130px] h-[100px] sm:h-[130px] rounded-full animate-pulse"
          style={{
            animationDuration: "5s",
            background:
              "radial-gradient(circle at 30% 30%, #ffffff 0%, #cbe3ff 60%, #82b4fc 100%)",
            boxShadow:
              "0 18px 36px rgba(90, 145, 230, 0.2), inset 0 -6px 14px rgba(60, 110, 200, 0.25)",
          }}
        />
      </div>

      {/* =========================================================
          MAIN CONTAINER (TRANSLUCENT GLASS)
      ========================================================== */}
      <main className="relative z-10 w-full max-w-md">
        <div className="w-full bg-white/70 backdrop-blur-2xl rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(110,80,160,0.12)] border border-white/80 p-7 sm:p-9">
          {/* Header & Logo */}
          <div className="text-center mb-6">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-md shadow-purple-500/20">
                <ListTodo className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold text-slate-900 tracking-tight">
                Focus<span className="text-purple-600">Flow</span>
              </span>
            </div>

            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-500/10 to-indigo-500/10 border border-purple-200/50 flex items-center justify-center mx-auto mb-3 shadow-inner">
              <Lock className="w-6 h-6 text-purple-600" />
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Reset Password
            </h2>

            <p className="text-xs text-slate-500 mt-1.5 max-w-xs mx-auto leading-relaxed">
              Enter the OTP sent to your email and choose a new password.
            </p>
          </div>

          {/* Security Info Badge */}
          <div className="flex items-center gap-3 p-3 mb-6 rounded-2xl bg-purple-50/80 border border-purple-100/80 backdrop-blur-sm">
            <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-sm shrink-0">
              <ShieldCheck className="w-4 h-4 text-purple-600" />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800">
                Secure password reset
              </p>

              <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                {email || "Verify your account with the OTP"}
              </p>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-5 p-3.5 bg-red-50/90 border border-red-200/80 rounded-2xl text-xs text-red-600 flex items-center gap-3 backdrop-blur-sm">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          {/* Success Alert */}
          {success && (
            <div className="mb-5 p-3.5 bg-emerald-50/90 border border-emerald-200/80 rounded-2xl text-xs text-emerald-600 flex items-center gap-3 backdrop-blur-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span className="font-medium">
                Password reset successful! Redirecting to login...
              </span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* OTP Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                OTP Code
              </label>
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={handleOtpChange}
                  placeholder="123456"
                  disabled={loading || success}
                  className="w-full h-12 pl-11 pr-4 bg-white/80 border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-purple-600 focus:ring-4 focus:ring-purple-500/10 shadow-sm font-mono tracking-[0.3em] font-semibold disabled:opacity-60"
                />
                <Key className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* New Password Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={handlePasswordChange}
                  placeholder="Create a strong password"
                  disabled={loading || success}
                  className="w-full h-12 pl-4 pr-11 bg-white/80 border border-slate-200/90 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-purple-600 focus:ring-4 focus:ring-purple-500/10 shadow-sm font-medium disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={loading || success}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-600 transition-colors disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {newPassword.length > 0 && (
                <div className="mt-3 space-y-2 px-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">
                      Password Strength:
                    </span>
                    <span
                      className={`font-bold ${
                        strengthMeta.label === "Strong"
                          ? "text-emerald-600"
                          : strengthMeta.label === "Medium"
                            ? "text-amber-600"
                            : "text-red-500"
                      }`}
                    >
                      {strengthMeta.label}
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${strengthMeta.color} ${strengthMeta.width}`}
                    />
                  </div>

                  {/* Rules Checklist */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2">
                    {passwordRules.map((rule, idx) => {
                      const isPassed = rule.test(newPassword);

                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-1.5 text-[11px]"
                        >
                          {isPassed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                          )}

                          <span
                            className={
                              isPassed
                                ? "text-slate-700 font-medium"
                                : "text-slate-400"
                            }
                          >
                            {rule.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={handleConfirmPasswordChange}
                  placeholder="Confirm your password"
                  disabled={loading || success}
                  className={`w-full h-12 pl-4 pr-11 bg-white/80 border rounded-xl text-xs text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 focus:bg-white focus:ring-4 shadow-sm font-medium disabled:opacity-60 ${
                    passwordsDoNotMatch
                      ? "border-red-400 focus:border-red-500 focus:ring-red-500/10"
                      : passwordsMatch
                        ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/10"
                        : "border-slate-200/90 focus:border-purple-600 focus:ring-purple-500/10"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  disabled={loading || success}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-600 transition-colors disabled:opacity-50"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Confirm Password Match Status */}
              {confirmPassword.length > 0 && (
                <div className="mt-2 px-1 flex items-center gap-1.5">
                  {passwordsMatch ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-[11px] text-emerald-600 font-semibold">
                        Passwords match
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5 text-red-500" />
                      <span className="text-[11px] text-red-500 font-semibold">
                        Passwords do not match
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || success}
              className="w-full h-12 mt-2 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:opacity-95 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20 transition-all duration-200 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span>{loading ? "Updating..." : "Update Password"}</span>
            </button>
          </form>

          {/* Back To Login */}
          <div className="mt-6 pt-5 border-t border-slate-200/60 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-purple-600 transition-all duration-200 group"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
              <span>Back to Sign In</span>
            </Link>
          </div>

          {/* Footer Text */}
          <p className="text-center text-[10px] font-medium text-slate-400 mt-5">
            FocusFlow • Secure Account Recovery
          </p>
        </div>
      </main>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading reset password...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
