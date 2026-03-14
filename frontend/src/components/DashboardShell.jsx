import { useState } from "react";

export default function DashboardShell({ children, userRole, onRoleToggle }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen px-4 py-6 md:px-6 xl:px-8">
      <div className="mx-auto max-w-[1600px]">
        {/* Modern top bar with Namibian flag colors */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-gradient-to-r from-[#002F6C]/30 via-[#C41E3A]/30 to-[#009A44]/30 p-4 backdrop-blur-xl shadow-[0_0_30px_rgba(196,30,58,0.2)]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#C41E3A] via-[#FFCD00] to-[#002F6C] text-white shadow-lg">
              <span className="text-lg font-bold">🇳🇦</span>
            </div>
            <div>
              <h1 className="text-xl font-semibold text-white md:text-2xl">
                Namibia Logistics Command
              </h1>
              <p className="text-xs text-slate-400">
                Real‑time dispatch & guidance
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Flag-inspired decorative element */}
            <div className="hidden md:flex h-8 w-32 overflow-hidden rounded-full">
              <div className="h-full w-1/4 bg-[#002F6C]"></div>
              <div className="h-full w-1/4 bg-[#C41E3A]"></div>
              <div className="h-full w-1/4 bg-[#009A44]"></div>
              <div className="h-full w-1/4 bg-[#FFCD00]"></div>
            </div>

            {/* Role switcher with red accent */}
            <button
              onClick={onRoleToggle}
              className="flex items-center gap-2 rounded-full border border-[#C41E3A]/30 bg-[#C41E3A]/10 px-4 py-2 text-sm text-slate-300 transition hover:bg-[#C41E3A]/20 hover:border-[#C41E3A]/50 shadow-[0_0_15px_rgba(196,30,58,0.2)]"
            >
              <span className="text-lg">👤</span>
              <span className="hidden sm:inline">
                {userRole === "admin" ? "Admin" : "Driver"} view
              </span>
              <span className="sm:hidden">
                {userRole === "admin" ? "A" : "D"}
              </span>
            </button>
          </div>
        </div>

        {/* Decorative sun ray (inspired by Namibian flag sun) */}
        <div className="relative">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-[#FFCD00] opacity-5 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-[#C41E3A] opacity-5 rounded-full blur-3xl"></div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
