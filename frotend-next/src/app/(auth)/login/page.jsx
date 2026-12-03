"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../context/AuthContext";
import { loginApi } from "../../../lib/services/auth";

import {
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  ListTodo,
  Sparkles,
} from "lucide-react";

export default function Login() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { loginUser } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const res = await loginApi(formData);
      const data = res?.data || res;

      // ✅ Yeh cookie set karega taake middleware ko token mil sakay
      if (data?.token) {
        document.cookie = `auth_token=${data.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
      }

      const isLogged = loginUser(data);

      if (isLogged) {
        router.push("/dashboard");
      } else {
        setError("Login succeeded but failed to parse user session.");
      }
    } catch (err) {
      const msg = err?.response?.data?.message || "Invalid email or password";

      setError(msg);

      if (
        err?.response?.status === 403 &&
        msg.toLowerCase().includes("verify")
      ) {
        router.push(
          `/verify-email?email=${encodeURIComponent(formData.email)}`,
        );
      }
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
          className="absolute top-[8%] right-[10%] w-[260px] sm:w-[320px] h-[260px] sm:h-[320px] rounded-full animate-bounce duration-1000"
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
          <div className="w-full lg:w-1/2 bg-white/70 backdrop-blur-md flex items-center justify-center px-8 sm:px-12 lg:px-14 py-12">
            <div className="w-full max-w-md">
              {/* Logo */}
              <div className="mb-8">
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
              <div className="mb-8">
                <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  Welcome back
                </h2>
                <p className="text-sm text-slate-500 mt-1.5">
                  Sign in to access your workspace and tasks
                </p>
              </div>

              {/* Error Alert */}
              {error && (
                <div className="mb-6 p-4 bg-red-50/90 border border-red-200/80 rounded-2xl text-sm text-red-600 flex items-center gap-3 backdrop-blur-sm">
                  <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
                  <span className="font-medium">{error}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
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
                      placeholder="name@example.com"
                      className="w-full h-12 px-4 pr-11 bg-white/80 border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-purple-600 focus:ring-4 focus:ring-purple-500/10 shadow-sm"
                    />
                    <Mail className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Password
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-xs text-purple-600 hover:text-purple-700 font-semibold transition-colors"
                    >
                      Forgot Password
                    </Link>
                  </div>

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
                      placeholder="••••••••"
                      className="w-full h-12 px-4 pr-20 bg-white/80 border border-slate-200/90 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all duration-200 focus:bg-white focus:border-purple-600 focus:ring-4 focus:ring-purple-500/10 shadow-sm"
                    />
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
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 mt-2 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:opacity-95 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20 transition-all duration-200 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span>{loading ? "Signing in..." : "Sign In"}</span>
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              {/* Footer */}
              <div className="mt-8 text-center">
                <p className="text-sm text-slate-500">
                  Don't have an account?{" "}
                  <Link
                    href="/signup"
                    className="font-semibold text-purple-600 hover:text-purple-700 transition-colors"
                  >
                    Create account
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
                  <span>Welcome back to FocusFlow</span>
                </div>

                <h2 className="text-3xl font-extrabold text-white leading-tight drop-shadow-sm">
                  Organize, prioritize, & complete tasks.
                </h2>

                <p className="text-purple-100/80 mt-3 text-sm leading-relaxed">
                  Your workflow dashboard is ready. Stay on top of your focus
                  blocks today.
                </p>
              </div>

              {/* Showcase Graphics */}
              <div className="relative flex justify-center items-center my-8">
                {/* Top Badge Floating Card */}
                <div className="absolute -top-3 -left-2 bg-white/90 backdrop-blur-md rounded-2xl shadow-lg p-3 w-40 border border-white/60">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] font-bold text-slate-800">
                        Done Early
                      </p>
                      <p className="text-[9px] text-slate-400">Design System</p>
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
                          Daily Target
                        </p>
                        <p className="text-lg font-extrabold text-purple-900 mt-0.5">
                          85%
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
                        Focus Mode
                      </p>
                      <p className="text-[9px] text-slate-400">
                        Active Session
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quote */}
              <div className="border-t border-white/15 pt-4">
                <p className="text-white text-xs font-semibold tracking-wide">
                  "Plan less. Accomplish more."
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
