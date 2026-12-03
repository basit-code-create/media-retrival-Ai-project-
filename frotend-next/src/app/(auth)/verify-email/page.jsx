"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  MailCheck,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  ListTodo,
} from "lucide-react";

import { verifyEmailApi, resendOTPApi } from "@/lib/services/auth";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const emailParam = searchParams.get("email") || "";

  const email = emailParam;
  const [otp, setOtp] = useState(Array(6).fill(""));
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const inputRefs = useRef([]);

  useEffect(() => {
    if (emailParam && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [emailParam]);

  const handleChange = (index, value) => {
    const numericValue = value.replace(/\D/g, "");

    if (!numericValue) {
      const updatedOtp = [...otp];
      updatedOtp[index] = "";
      setOtp(updatedOtp);
      return;
    }

    const updatedOtp = [...otp];
    updatedOtp[index] = numericValue.charAt(numericValue.length - 1);

    setOtp(updatedOtp);
    setError("");
    setMessage("");

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === "Backspace") {
      if (otp[index]) {
        const updatedOtp = [...otp];
        updatedOtp[index] = "";
        setOtp(updatedOtp);
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();

        const updatedOtp = [...otp];
        updatedOtp[index - 1] = "";
        setOtp(updatedOtp);
      }

      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();

    const pastedData = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (!pastedData) return;

    const updatedOtp = Array(6).fill("");

    pastedData.split("").forEach((digit, index) => {
      updatedOtp[index] = digit;
    });

    setOtp(updatedOtp);
    setError("");
    setMessage("");

    const focusIndex = Math.min(pastedData.length, 5);
    inputRefs.current[focusIndex]?.focus();
  };

  const handleVerify = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    const fullOtp = otp.join("");

    if (!email.trim()) {
      setError("Email address is required.");
      return;
    }

    if (fullOtp.length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    try {
      setLoading(true);

      const response = await verifyEmailApi({
        email: email.trim(),
        otp: fullOtp,
      });

      const token = response?.token || response?.data?.token;
      const userInfo = response?.user || response?.data?.user;

      if (token) {
        // 1. LocalStorage mein save karein (agar app kahin aur use kar rahe hain)
        localStorage.setItem("token", token);

        // 2. 🔑 🛑 Sab se ahem: Middleware ke liye Cookie set karein!
        document.cookie = `auth_token=${token}; path=/; max-age=${60 * 60 * 24 * 7}; Secure; SameSite=Lax`;
      }

      if (userInfo) {
        localStorage.setItem("userInfo", JSON.stringify(userInfo));
      }

      setMessage("Email verified successfully! Redirecting to dashboard...");

      // 3. 🚀 Login ke bajaye direct Dashboard par bhejiye
      setTimeout(() => {
        router.push("/dashboard");
      }, 1500);
    } catch (err) {
      console.error("Verify email error:", err);

      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Unable to verify email. Please try again.";

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setResending(true);

      await resendOTPApi({
        email: email.trim(),
      });

      setOtp(Array(6).fill(""));
      setMessage("A new verification code has been sent to your email.");

      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 100);
    } catch (err) {
      console.error("Resend OTP error:", err);

      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        "Unable to resend verification code.";

      setError(errorMessage);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#f3f0f7] flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden font-sans select-none">
      {/* =========================================================
          BACKGROUND WITH UNIQUE 3D PASTEL GEOMETRIC ANIMATIONS
      ========================================================== */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Soft Pastel Mesh Background */}
        <div
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(circle at 15% 20%, rgba(220, 235, 255, 0.95) 0%, transparent 50%),
              radial-gradient(circle at 85% 80%, rgba(240, 220, 255, 0.9) 0%, transparent 50%),
              radial-gradient(circle at 50% 50%, rgba(255, 225, 235, 0.7) 0%, transparent 45%),
              linear-gradient(135deg, #f5f2fa 0%, #eae5f7 100%)
            `,
          }}
        />

        {/* 3D Shape 1: Top-Right Soft Floating Sphere */}
        <div
          className="absolute -top-12 -right-12 w-[220px] sm:w-[280px] h-[220px] sm:h-[280px] rounded-full animate-pulse"
          style={{
            animationDuration: "6s",
            background:
              "radial-gradient(circle at 35% 35%, #ffffff 0%, #d8c2ff 50%, #a272f5 100%)",
            boxShadow:
              "0 30px 60px rgba(140, 90, 220, 0.2), inset 0 -10px 20px rgba(100, 50, 180, 0.3)",
          }}
        />

        {/* 3D Shape 2: Bottom-Left Rotating Prism / Pyramid Card */}
        <div
          className="absolute -bottom-10 -left-10 w-[200px] sm:w-[250px] h-[200px] sm:h-[250px] rounded-[50px] animate-spin"
          style={{
            animationDuration: "28s",
            background:
              "linear-gradient(135deg, #ffffff 0%, #ffd8e8 40%, #f39bc2 100%)",
            boxShadow:
              "0 25px 50px rgba(220, 100, 160, 0.25), inset 0 -8px 16px rgba(180, 60, 120, 0.2)",
          }}
        />

        {/* 3D Shape 3: Floating Blue Pill */}
        <div
          className="absolute top-[25%] left-[10%] w-[90px] sm:w-[110px] h-[180px] sm:h-[220px] rounded-full animate-bounce"
          style={{
            animationDuration: "8s",
            transform: "rotate(30deg)",
            background:
              "linear-gradient(160deg, #ffffff 0%, #cbe3ff 50%, #7db3fd 100%)",
            boxShadow:
              "0 20px 40px rgba(90, 145, 230, 0.2), inset 0 -10px 18px rgba(50, 110, 200, 0.25)",
          }}
        />
      </div>

      {/* =========================================================
          MAIN CONTAINER (GLASS CARD)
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
              <MailCheck className="w-6 h-6 text-purple-600" />
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Verify your email
            </h2>

            <p className="text-xs text-slate-500 mt-1.5 max-w-xs mx-auto leading-relaxed">
              We have sent a 6-digit verification code to your email address.
              Enter the code below.
            </p>
          </div>

          {/* Email Badge */}
          <div className="flex items-center gap-3 p-3 mb-6 rounded-2xl bg-purple-50/80 border border-purple-100/80 backdrop-blur-sm">
            <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-sm shrink-0">
              <MailCheck className="w-4 h-4 text-purple-600" />
            </div>

            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">
                Verification email sent to
              </p>

              <p className="text-xs font-bold text-slate-800 truncate">
                {email || "your email address"}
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
          {message && (
            <div className="mb-5 p-3.5 bg-emerald-50/90 border border-emerald-200/80 rounded-2xl text-xs text-emerald-600 flex items-center gap-3 backdrop-blur-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span className="font-medium">{message}</span>
            </div>
          )}

          {/* OTP Form */}
          <form onSubmit={handleVerify}>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-3 text-center">
              Enter 6-Digit Code
            </label>

            {/* 6 Digit Inputs */}
            <div className="flex justify-between gap-1.5 sm:gap-2 mb-6">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    inputRefs.current[index] = element;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={1}
                  value={digit}
                  onChange={(event) => handleChange(index, event.target.value)}
                  onKeyDown={(event) => handleKeyDown(index, event)}
                  onPaste={handlePaste}
                  disabled={loading || resending}
                  className="w-10 sm:w-12 h-12 sm:h-14 bg-white/80 border border-slate-200/90 rounded-xl text-center text-lg sm:text-xl font-bold text-slate-900 outline-none transition-all duration-200 focus:bg-white focus:border-purple-600 focus:ring-4 focus:ring-purple-500/10 shadow-sm disabled:opacity-60 font-mono"
                  aria-label={`Verification digit ${index + 1}`}
                />
              ))}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || resending}
              className="w-full h-12 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:opacity-95 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20 transition-all duration-200 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <span>Verify Email</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Resend Action */}
          <div className="mt-6 text-center">
            <p className="text-xs text-slate-500">
              Didn&apos;t receive the code?
            </p>

            <button
              type="button"
              onClick={handleResend}
              disabled={resending || loading}
              className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 hover:text-purple-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
              />
              <span>{resending ? "Sending code..." : "Resend code"}</span>
            </button>
          </div>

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
          <div className="flex items-center justify-center gap-1.5 mt-5 text-[10px] font-medium text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-500" />
            <span>FocusFlow • Safe & Secure Authentication</span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading email verification...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
