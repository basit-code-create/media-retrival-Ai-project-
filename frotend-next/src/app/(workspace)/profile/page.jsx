"use client";

import { useAuth } from "@/context/AuthContext";
import {
  UserCheck,
  Mail,
  ShieldCheck,
  User,
  Hash,
  Sparkles,
} from "lucide-react";

export default function ProfilePage() {
  const { user } = useAuth();

  const getInitials = (name) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* ================= PROFILE HEADER BANNER ================= */}
      <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-3xl p-6 sm:p-8 shadow-[0_10px_40px_rgba(110,80,160,0.06)] relative overflow-hidden">
        {/* Background Gradients & Glow */}
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-56 h-56 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {/* Avatar with Glow */}
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-3xl blur-md opacity-30 animate-pulse" />
              <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-purple-600 to-indigo-600 border-2 border-white/80 flex items-center justify-center text-white text-2xl font-black shadow-xl shrink-0">
                {getInitials(user?.name)}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-100 text-[10px] font-bold text-purple-600 tracking-wider uppercase flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-purple-500" />
                  Verified Member
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {user?.name || "User Profile"}
              </h1>

              <p className="text-xs text-slate-500 mt-1 font-medium">
                {user?.email || "Manage your account workspace settings"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto bg-emerald-50/80 border border-emerald-100/80 px-4 py-2.5 rounded-2xl shadow-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold text-emerald-700">
              Account Active
            </span>
          </div>
        </div>
      </div>

      {/* ================= DETAILS GRID SECTION ================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Full Name Card */}
        <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-2xl p-5 hover:border-purple-200/80 hover:bg-white/90 transition-all duration-300 shadow-[0_8px_30px_rgba(110,80,160,0.04)] group">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-purple-50/80 border border-purple-100/80 flex items-center justify-center text-purple-600 shadow-sm shrink-0 group-hover:scale-105 transition-transform">
              <UserCheck className="w-5 h-5 stroke-[2]" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Full Name
              </p>
              <p className="text-xs sm:text-sm font-bold text-slate-800 mt-1 truncate">
                {user?.name || "N/A"}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Displayed across workspaces
              </p>
            </div>
          </div>
        </div>

        {/* Email Address Card */}
        <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-2xl p-5 hover:border-purple-200/80 hover:bg-white/90 transition-all duration-300 shadow-[0_8px_30px_rgba(110,80,160,0.04)] group">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-purple-50/80 border border-purple-100/80 flex items-center justify-center text-purple-600 shadow-sm shrink-0 group-hover:scale-105 transition-transform">
              <Mail className="w-5 h-5 stroke-[2]" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Email Address
              </p>
              <p className="text-xs sm:text-sm font-bold text-slate-800 mt-1 truncate">
                {user?.email || "N/A"}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Primary login email
              </p>
            </div>
          </div>
        </div>

        {/* Account ID Card */}
        <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-2xl p-5 hover:border-purple-200/80 hover:bg-white/90 transition-all duration-300 shadow-[0_8px_30px_rgba(110,80,160,0.04)] group">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-purple-50/80 border border-purple-100/80 flex items-center justify-center text-purple-600 shadow-sm shrink-0 group-hover:scale-105 transition-transform">
              <Hash className="w-5 h-5 stroke-[2]" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Account ID / UID
              </p>
              <p className="text-xs font-mono font-bold text-slate-800 mt-1 truncate">
                {user?._id || user?.id || "N/A"}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Unique system identifier
              </p>
            </div>
          </div>
        </div>

        {/* Security & Protection Card */}
        <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-2xl p-5 hover:border-emerald-200/80 hover:bg-white/90 transition-all duration-300 shadow-[0_8px_30px_rgba(110,80,160,0.04)] group">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shadow-sm shrink-0 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-5 h-5 stroke-[2]" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Security Level
              </p>
              <p className="text-xs sm:text-sm font-bold text-emerald-600 mt-1 truncate flex items-center gap-1.5">
                <span>Fully Protected & Encrypted</span>
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Session authenticated via JWT
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
