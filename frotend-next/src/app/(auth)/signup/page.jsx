"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signupApi } from "../../../lib/services/auth";

import {
  ArrowRight,
  User,
  Mail,
  Lock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ListTodo,
  Sparkles,
  Eye,
  EyeOff,
} from "lucide-react";

export default function Signup() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const router = useRouter();

  // Password Rules
  const passwordRules = [
    {
      label: "At least 8 characters",
      test: (p) => p.length >= 8,
    },
    {
      label: "Contains uppercase letter",
      test: (p) => /[A-Z]/.test(p),
    },
    {
      label: "Contains lowercase letter",
      test: (p) => /[a-z]/.test(p),
    },
    {
      label: "Contains a number",
      test: (p) => /[0-9]/.test(p),
    },
    {
      label: "Contains special character (@$!%*?&)",
      test: (p) => /[@$!%*?&]/.test(p),
    },
  ];

  const passedRulesCount = passwordRules.filter((rule) =>
    rule.test(formData.password),
  ).length;

  const getStrengthMeta = () => {
    if (formData.password.length === 0) {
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    // Password validation
    if (passedRulesCount < passwordRules.length) {
      setError("Please ensure your password meets all safety standards below.");
      return;
    }

    setLoading(true);

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      password: formData.password,
    };

    try {
      const response = await signupApi(payload);

      const resData = response?.data;

      const targetEmail =
        resData?.email || resData?.user?.email || payload.email;

      router.push(`/verify-email?email=${encodeURIComponent(targetEmail)}`);
    } catch (err) {
      console.error("Signup Error:", err);

      const errorMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Registration failed. Please try again.";

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#f3f0f7] flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden font-sans select-none">
      {/* ================= DYNAMIC 3D PASTEL BACKGROUND ================= */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Soft Pastel Mesh Gradient Canvas */}
        <div
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(circle at 15% 20%, rgba(255, 230, 240, 0.9) 0%, transparent 45%),
              radial-gradient(circle at 85% 75%, rgba(255, 225, 200, 0.85) 0%, transparent 50%),
              radial-gradient(circle at 75% 15%, rgba(225, 215, 255, 0.9) 0%, transparent 45%),
              radial-gradient(circle at 25% 85%, rgba(215, 235, 255, 0.9) 0%, transparent 50%),
              linear-gradient(135deg, #f7f4fc 0%, #ebe7f5 100%)
            `,
          }}
        />

        {/* Floating 3D Pastel Spheres */}
        {/* Sphere 1: Top-Right Large */}
        <div
          className="absolute top-[8%] right-[10%] w-[260px] sm:w-[320px] h-[260px] sm:h-[320px] rounded-full animate-bounce"
          style={{
            animationDuration: "6s",
            background:
              "radial-gradient(circle at 32% 28%, #ffffff 0%, #eddcfd 35%, #caadfb 70%, #a282ea 100%)",
            boxShadow:
              "0 30px 60px -12px rgba(122, 85, 200, 0.22), inset 0 -10px 20px rgba(130, 90, 210, 0.3)",
          }}
        />

        {/* Sphere 2: Bottom-Left Medium */}
        <div
          className="absolute bottom-[10%] left-[8%] w-[180px] sm:w-[240px] h-[180px] sm:h-[240px] rounded-full animate-pulse"
          style={{
            animationDuration: "8s",
            background:
              "radial-gradient(circle at 32% 28%, #ffffff 0%, #ebdcfd 40%, #c4aaed 75%, #9b7de2 100%)",
            boxShadow:
              "0 25px 50px -10px rgba(138, 100, 210, 0.2), inset 0 -8px 16px rgba(120, 80, 190, 0.25)",
          }}
        />

        {/* Sphere 3: Small Foreground Right */}
        <div
          className="absolute top-[52%] right-[22%] w-[80px] sm:w-[110px] h-[80px] sm:h-[110px] rounded-full z-20 animate-bounce"
          style={{
            animationDuration: "5s",
            background:
              "radial-gradient(circle at 35% 30%, #ffffff 0%, #f6e8ff 45%, #d5beff 80%, #a88be8 100%)",
            boxShadow:
              "0 15px 35px -5px rgba(140, 100, 220, 0.25), inset 0 -5px 10px rgba(110, 70, 180, 0.25)",
          }}
        />

        {/* Sphere 4: Blurring Background Top-Left */}
        <div
          className="absolute top-[20%] left-[18%] w-[120px] h-[120px] rounded-full blur-[3px] opacity-70 animate-pulse"
          style={{
            animationDuration: "7s",
            background:
              "radial-gradient(circle at 32% 28%, #ffffff 0%, #f3e8fe 40%, #cbb1f7 80%, #a080e5 100%)",
            boxShadow: "0 15px 30px rgba(130, 90, 200, 0.15)",
          }}
        />
      </div>

      {/* ================= MAIN CONTAINER (TRANSLUCENT GLASS) ================= */}
      <main className="relative z-10 w-full max-w-5xl">
        <div className="w-full bg-white/65 backdrop-blur-2xl rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(110,80,160,0.12)] border border-white/80 flex flex-col lg:flex-row min-h-[620px]">
          {/* ================= LEFT SIDE (FORM) ================= */}
          <div className="w-full lg:w-1/2 bg-white/70 backdrop-blur-md flex items-center justify-center px-8 sm:px-12 lg:px-14 py-10">
            <div className="w-full max-w-md">
              {/* Logo */}
              <div className="mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-md shadow-purple-500/20">
                    <ListTodo className="w-5 h-5 text-white" />
                  </div>
                  <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                    Focus<span className="text-purple-600">Flow</span>
                  </h1>
                </div>
              </div>

              {/* Heading */}
              <div className="mb-6">
                <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  Create Account
                </h2>
                <p className="text-sm text-slate-500 mt-1.5">
                  Start organizing your tasks and stay focused with FocusFlow.
                </p>
              </div>

              {/* Error Alert */}
              {error && (
                <div className="mb-5 p-3.5 bg-red-50/90 border border-red-200/80 rounded-2xl text-sm text-red-600 flex items-center gap-3 backdrop-blur-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span className="font-medium text-xs sm:text-sm">
                    {error}
                  </span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Full Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    Full Name
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          name: e.target.value,
                        })
                      }
                      placeholder="Enter your full name"
                      className="w-full h-12 px-4 pr-11 bg-white/80 border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-purple-600 focus:ring-4 focus:ring-purple-500/10 shadow-sm"
                    />
                    <User className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          email: e.target.value,
                        })
                      }
                      placeholder="Enter your email"
                      className="w-full h-12 px-4 pr-11 bg-white/80 border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-purple-600 focus:ring-4 focus:ring-purple-500/10 shadow-sm"
                    />
                    <Mail className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    Password
                  </label>

                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          password: e.target.value,
                        })
                      }
                      placeholder="Create a strong password"
                      className="w-full h-12 px-4 pr-20 bg-white/80 border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-purple-600 focus:ring-4 focus:ring-purple-500/10 shadow-sm"
                    />
                    <Lock className="w-5 h-5 text-slate-400 absolute right-12 top-1/2 -translate-y-1/2" />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-600 transition-colors p-1"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Password Strength Indicator */}
                  {formData.password.length > 0 && (
                    <div className="mt-3 space-y-2 px-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">
                          Password Strength:
                        </span>
                        <span className="font-semibold text-slate-700">
                          {strengthMeta.label}
                        </span>
                      </div>

                      <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${strengthMeta.color} ${strengthMeta.width}`}
                        />
                      </div>

                      {/* Rules */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                        {passwordRules.map((rule, idx) => {
                          const isPassed = rule.test(formData.password);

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

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 mt-2 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:opacity-95 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20 transition-all duration-200 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span>
                    {loading ? "Creating Account..." : "Create Account"}
                  </span>
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              {/* Login Link */}
              <div className="mt-6 text-center">
                <p className="text-sm text-slate-500">
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-semibold text-purple-600 hover:text-purple-700 transition-colors"
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            </div>
          </div>

          {/* ================= RIGHT SIDE (TRANSLUCENT SHOWCASE) ================= */}
          <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-gradient-to-br from-purple-900/40 via-indigo-950/50 to-slate-900/60 backdrop-blur-xl items-center justify-center p-12 border-l border-white/20">
            <div className="relative z-10 text-center w-full max-w-md flex flex-col justify-between h-full py-2">
              {/* Header Text */}
              <div>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-white/90 text-xs font-medium backdrop-blur-md mb-6">
                  <Sparkles className="w-3.5 h-3.5 text-purple-200" />
                  <span>Built for focused productivity</span>
                </div>

                <h2 className="text-3xl font-extrabold text-white leading-tight drop-shadow-sm">
                  Turn your plans into progress.
                </h2>

                <p className="text-purple-100/80 mt-3 text-sm leading-relaxed">
                  Create tasks, track your progress, and keep everything
                  organized in one simple workspace.
                </p>
              </div>

              {/* Showcase Graphics */}
              <div className="relative flex justify-center items-center my-8">
                {/* Top Badge Floating Card */}
                <div className="absolute -top-3 -left-2 bg-white/90 backdrop-blur-md rounded-2xl shadow-lg p-3 w-44 border border-white/60">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] font-bold text-slate-800">
                        Complete project
                      </p>
                      <p className="text-[9px] text-slate-400">
                        Task completed
                      </p>
                    </div>
                  </div>
                </div>

                {/* Central Widget Mockup */}
                <div className="w-64 bg-white/90 backdrop-blur-md rounded-2xl shadow-xl p-4 border border-white/60 text-left">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-purple-100 flex items-center justify-center">
                        <ListTodo className="w-3.5 h-3.5 text-purple-600" />
                      </div>
                      <div>
                        <div className="w-16 h-2 bg-slate-200 rounded-full" />
                        <div className="w-10 h-1.5 bg-slate-100 rounded-full mt-1" />
                      </div>
                    </div>
                    <div className="w-5 h-5 rounded-full bg-purple-100" />
                  </div>

                  <div className="bg-purple-50/90 rounded-xl p-3 mb-3 border border-purple-100">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[9px] text-purple-600 font-semibold uppercase tracking-wider">
                          Today's progress
                        </p>
                        <p className="text-lg font-extrabold text-purple-900 mt-0.5">
                          75%
                        </p>
                      </div>
                      <div className="w-8 h-8 rounded-full border-3 border-purple-200 border-t-purple-600 flex items-center justify-center">
                        <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50/80">
                      <div className="w-3.5 h-3.5 rounded-full bg-purple-600 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                      </div>
                      <div className="w-24 h-1.5 bg-slate-300 rounded-full" />
                    </div>
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50/80">
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-purple-300 shrink-0" />
                      <div className="w-16 h-1.5 bg-slate-200 rounded-full" />
                    </div>
                  </div>
                </div>

                {/* Bottom Badge Floating Card */}
                <div className="absolute -bottom-3 -right-2 bg-white/90 backdrop-blur-md rounded-2xl shadow-lg p-3 w-40 border border-white/60">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-xl bg-indigo-100 flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4 text-indigo-600" />
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] font-bold text-slate-800">
                        Stay organized
                      </p>
                      <p className="text-[9px] text-slate-400">FocusFlow</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quote */}
              <div className="border-t border-white/15 pt-4">
                <p className="text-white text-xs font-semibold tracking-wide">
                  "Plan less. Accomplish more."
                </p>
                <p className="text-purple-200/70 text-[11px] mt-0.5">
                  Your tasks, your progress, your FocusFlow.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
