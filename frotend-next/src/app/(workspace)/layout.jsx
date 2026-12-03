"use client";

import { Suspense } from "react";
import Sidebar from "@/app/components/common/Sidebar";
import { usePathname } from "next/navigation";

export default function WorkspaceLayout({ children }) {
  const pathname = usePathname();
  const isDashboard = pathname === "/dashboard";

  return (
    <div className="flex h-screen bg-[#f3f0f7] text-slate-900 relative overflow-hidden font-sans select-none">
      {/* =========================================================
          ENHANCED 3D PASTEL GEOMETRIC ANIMATIONS BACKGROUND
      ========================================================== */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        {/* Dynamic Light Mesh Gradient */}
        <div
          className="absolute inset-0 opacity-90"
          style={{
            background: `
              radial-gradient(circle at 20% 30%, rgba(215, 230, 255, 0.95) 0%, transparent 50%),
              radial-gradient(circle at 80% 75%, rgba(250, 210, 245, 0.9) 0%, transparent 50%),
              radial-gradient(circle at 50% 40%, rgba(255, 230, 220, 0.8) 0%, transparent 45%),
              linear-gradient(135deg, #f8f5fc 0%, #eae1f8 100%)
            `,
          }}
        />

        {/* 3D Floating Shape 1: Active Glowing Sphere */}
        <div
          className="absolute top-[20%] -right-10 w-[380px] sm:w-[480px] h-[380px] sm:h-[480px] rounded-full blur-[2px]"
          style={{
            animation: "floatAndDrift1 14s ease-in-out infinite",
            background:
              "radial-gradient(circle at 35% 35%, #ffffff 0%, #d8b4fe 45%, #9333ea 100%)",
            opacity: 0.45,
            boxShadow:
              "0 40px 80px rgba(147, 51, 234, 0.3), inset 0 -20px 30px rgba(126, 34, 206, 0.4)",
          }}
        />

        {/* 3D Floating Shape 2: Shifting Soft Prism Card */}
        <div
          className="absolute -bottom-10 -left-10 w-[340px] sm:w-[420px] h-[340px] sm:h-[420px] rounded-[90px] blur-[2px]"
          style={{
            animation: "floatAndDrift2 20s ease-in-out infinite",
            background:
              "linear-gradient(135deg, #ffffff 0%, #fed7aa 35%, #f43f5e 100%)",
            opacity: 0.35,
            boxShadow:
              "0 40px 80px rgba(244, 63, 94, 0.25), inset 0 -15px 25px rgba(225, 29, 72, 0.3)",
          }}
        />

        {/* 3D Floating Shape 3: Vibrant Mid Capsule */}
        <div
          className="absolute top-[45%] left-[12%] w-[130px] sm:w-[160px] h-[260px] sm:h-[320px] rounded-full blur-[2px]"
          style={{
            animation: "floatAndDrift3 10s ease-in-out infinite",
            background:
              "linear-gradient(160deg, #ffffff 0%, #93c5fd 50%, #3b82f6 100%)",
            opacity: 0.4,
            boxShadow:
              "0 30px 60px rgba(59, 130, 246, 0.3), inset 0 -12px 22px rgba(37, 99, 235, 0.3)",
          }}
        />
      </div>

      {/* Persistent Global Sidebar with Higher Elevation */}
      <div className="relative z-20 h-full flex">
        <Suspense fallback={<div className="h-full w-16" />}>
          <Sidebar />
        </Suspense>
      </div>

      {/* Main Container Area - No Navbar, Direct Workspace Content */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative z-10 overflow-hidden bg-white/5 backdrop-blur-[0.5px]">
        {/* Main content view */}
        <main
          className={`flex-1 overflow-hidden w-full flex flex-col relative z-10 ${
            isDashboard
              ? "p-0"
              : "p-4 sm:p-6 md:p-8 overflow-y-auto custom-scrollbar"
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
