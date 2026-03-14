import { useState } from "react";
import {
  HomeIcon,
  TruckIcon,
  ChartBarIcon,
  MapIcon,
  BellIcon,
  UserCircleIcon,
  Cog6ToothIcon,
  ArrowRightStartOnRectangleIcon,
} from "@heroicons/react/24/outline";

export default function Navbar({ userRole, onRoleToggle, onNavigate }) {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-slate-200 shadow-sm">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and brand */}
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 shadow-sm">
              <span className="text-white font-bold text-sm">FL</span>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-slate-900 font-semibold text-sm">
                FleetLogic
              </h1>
              <p className="text-xs text-slate-500">Command Center</p>
            </div>
          </div>

          {/* Main navigation */}
          <div className="hidden md:flex items-center gap-1">
            <button
              onClick={() => onNavigate("dashboard")}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <HomeIcon className="w-4 h-4" />
              <span className="text-sm">Dashboard</span>
            </button>
            <button
              onClick={() => onNavigate("fleet")}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <TruckIcon className="w-4 h-4" />
              <span className="text-sm">Fleet</span>
            </button>
            <button
              onClick={() => onNavigate("routes")}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <MapIcon className="w-4 h-4" />
              <span className="text-sm">Routes</span>
            </button>
            <button
              onClick={() => onNavigate("analytics")}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <ChartBarIcon className="w-4 h-4" />
              <span className="text-sm">Analytics</span>
            </button>
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-3">
            {/* DRIVER MODE BUTTON - ADD THIS HERE */}
            {userRole === "driver" && (
              <button
                onClick={() => onNavigate("driver-view")}
                className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
              >
                <TruckIcon className="w-4 h-4" />
                <span className="hidden sm:inline">Driver Mode</span>
                <span className="sm:hidden">Drive</span>
              </button>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <BellIcon className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-blue-500 rounded-full"></span>
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-slate-200 py-2">
                  <div className="px-4 py-2 border-b border-slate-200">
                    <h3 className="text-sm font-medium text-slate-900">
                      Notifications
                    </h3>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    <div className="px-4 py-3 hover:bg-slate-50">
                      <p className="text-sm text-slate-900">
                        Truck #2 arrived at destination
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        2 minutes ago
                      </p>
                    </div>
                    <div className="px-4 py-3 hover:bg-slate-50">
                      <p className="text-sm text-slate-900">
                        Route optimization completed
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        15 minutes ago
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Role switcher */}
            <button
              onClick={onRoleToggle}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                userRole === "admin"
                  ? "bg-blue-50 text-blue-600 border border-blue-200"
                  : "bg-slate-100 text-slate-600 border border-slate-200"
              }`}
            >
              {userRole === "admin" ? "Admin Mode" : "Driver Mode"}
            </button>

            {/* User menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 p-1 rounded-lg hover:bg-slate-100 transition"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 flex items-center justify-center shadow-sm">
                  <UserCircleIcon className="w-5 h-5 text-white" />
                </div>
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-slate-200 py-1">
                  <button className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                    <UserCircleIcon className="w-4 h-4 text-slate-500" />
                    Profile
                  </button>
                  <button className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                    <Cog6ToothIcon className="w-4 h-4 text-slate-500" />
                    Settings
                  </button>
                  <div className="border-t border-slate-200 my-1"></div>
                  <button className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-slate-50 flex items-center gap-2">
                    <ArrowRightStartOnRectangleIcon className="w-4 h-4 text-red-500" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
