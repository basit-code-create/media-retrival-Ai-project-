"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { forgotPasswordApi } from "@/lib/services/auth";
import {
  KeyRound,
  ArrowRight,
  Mail,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
  ListTodo,
} from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      await forgotPasswordApi({ email });

      router.push(`/reset-password?email=${encodeURIComponent(email)}`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send reset code");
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
          className="absolute top-[10%] right-[12%] w-[240px] sm:w-[300px] h-[240px] sm:h-[300px] rounded-full animate-bounce"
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
          className="absolute bottom-[12%] left-[10%] w-[180px] sm:w-[220px] h-[180px] sm:h-[220px] rounded-full animate-pulse"
          style={{
            animationDuration: "8s",
            background:
              "radial-gradient(circle at 32% 28%, #ffffff 0%, #ebdcfd 40%, #c4aaed 75%, #9b7de2 100%)",
            boxShadow:
              "0 25px 50px -10px rgba(138, 100, 210, 0.2), inset 0 -8px 16px rgba(120, 80, 190, 0.25)",
          }}
        />

        {/* Sphere 3: Small Floating Decorative Sphere */}
        <div
          className="absolute top-[45%] left-[22%] w-[70px] sm:w-[90px] h-[70px] sm:h-[90px] rounded-full animate-bounce"
          style={{
            animationDuration: "5s",
            background:
              "radial-gradient(circle at 35% 30%, #ffffff 0%, #f6e8ff 45%, #d5beff 80%, #a88be8 100%)",
            boxShadow:
              "0 15px 35px -5px rgba(140, 100, 220, 0.25), inset 0 -5px 10px rgba(110, 70, 180, 0.25)",
          }}
        />
      </div>

      {/* ================= MAIN CONTAINER (TRANSLUCENT GLASS) ================= */}
      <main className="relative z-10 w-full max-w-md">
        <div className="w-full bg-white/70 backdrop-blur-2xl rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(110,80,160,0.12)] border border-white/80 p-7 sm:p-9">
          {/* Header Brand & Icon */}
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
              <KeyRound className="w-6 h-6 text-purple-600" />
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Forgot Password?
            </h2>

            <p className="text-xs text-slate-500 mt-1.5 max-w-xs mx-auto leading-relaxed">
              No worries. Enter your registered email and we&apos;ll send you an
              OTP to reset your password.
            </p>
          </div>

          {/* Security Badge */}
          <div className="flex items-center gap-3 p-3 mb-6 rounded-2xl bg-purple-50/80 border border-purple-100/80 backdrop-blur-sm">
            <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-sm shrink-0">
              <ShieldCheck className="w-4 h-4 text-purple-600" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">
                Secure Password Recovery
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                We&apos;ll verify your identity using OTP.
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

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full h-12 px-4 pr-11 bg-white/80 border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-purple-600 focus:ring-4 focus:ring-purple-500/10 shadow-sm"
                />
                <Mail className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 mt-2 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:opacity-95 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20 transition-all duration-200 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span>{loading ? "Sending OTP..." : "Send Reset OTP"}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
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

          {/* Bottom Footer Text */}
          <p className="text-center text-[10px] font-medium text-slate-400 mt-5">
            FocusFlow • Secure Account Recovery
          </p>
        </div>
      </main>
    </div>
  );
}
