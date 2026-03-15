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
  ChevronDownIcon,
  SunIcon,
  MoonIcon,
} from "@heroicons/react/24/outline";
import { useTheme } from "../context/ThemeContext";

export default function Navbar({
  userRole,
  onRoleToggle,
  onNavigate,
  drivers,
  selectedDriverId,
  onDriverChange,
}) {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showDriverMenu, setShowDriverMenu] = useState(false);
  const { isDarkMode, toggleDarkMode } = useTheme();

  const getDriverName = (id) => {
    const driverMap = {
      2: "Aina Alexa Imene",
      3: "David Temilade",
    };
    return driverMap[id] || `Driver ${id}`;
  };

  return (
    <nav
      className={`sticky top-0 z-50 backdrop-blur-xl border-b shadow-sm ${
        isDarkMode
          ? "bg-slate-900/95 border-slate-800"
          : "bg-white/95 border-slate-200"
      }`}
    >
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and brand */}
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 shadow-sm">
              <span className="text-white font-bold text-sm">FL</span>
            </div>
            <div className="hidden sm:block">
              <h1
                className={`font-semibold text-sm ${
                  isDarkMode ? "text-white" : "text-slate-900"
                }`}
              >
                FleetLogic
              </h1>
              <p
                className={`text-xs ${
                  isDarkMode ? "text-slate-400" : "text-slate-500"
                }`}
              >
                Command Center
              </p>
            </div>
          </div>

          {/* Main navigation */}
          <div className="hidden md:flex items-center gap-1">
            <button
              onClick={() => onNavigate("dashboard")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition ${
                isDarkMode
                  ? "text-slate-400 hover:text-white hover:bg-slate-800"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <HomeIcon className="w-4 h-4" />
              <span className="text-sm">Dashboard</span>
            </button>
            <button
              onClick={() => onNavigate("fleet")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition ${
                isDarkMode
                  ? "text-slate-400 hover:text-white hover:bg-slate-800"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <TruckIcon className="w-4 h-4" />
              <span className="text-sm">Fleet</span>
            </button>
            <button
              onClick={() => onNavigate("routes")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition ${
                isDarkMode
                  ? "text-slate-400 hover:text-white hover:bg-slate-800"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <MapIcon className="w-4 h-4" />
              <span className="text-sm">Routes</span>
            </button>
            <button
              onClick={() => onNavigate("analytics")}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg transition ${
                isDarkMode
                  ? "text-slate-400 hover:text-white hover:bg-slate-800"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <ChartBarIcon className="w-4 h-4" />
              <span className="text-sm">Analytics</span>
            </button>
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Dark mode toggle */}
            <button
              onClick={toggleDarkMode}
              className={`p-2 rounded-lg transition ${
                isDarkMode
                  ? "text-yellow-400 hover:bg-slate-800"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
              title={
                isDarkMode ? "Switch to light mode" : "Switch to dark mode"
              }
            >
              {isDarkMode ? (
                <SunIcon className="w-5 h-5" />
              ) : (
                <MoonIcon className="w-5 h-5" />
              )}
            </button>

            {/* Driver Selector - Always visible */}
            <div className="relative">
              <button
                onClick={() => setShowDriverMenu(!showDriverMenu)}
                className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg transition ${
                  isDarkMode
                    ? "bg-slate-800 hover:bg-slate-700"
                    : "bg-slate-100 hover:bg-slate-200"
                }`}
              >
                <TruckIcon
                  className={`w-4 h-4 ${
                    isDarkMode ? "text-slate-400" : "text-slate-600"
                  }`}
                />
                <span
                  className={`hidden sm:inline text-sm font-medium ${
                    isDarkMode ? "text-slate-300" : "text-slate-700"
                  }`}
                >
                  {getDriverName(selectedDriverId)}
                </span>
                <span
                  className={`sm:hidden text-sm font-medium ${
                    isDarkMode ? "text-slate-300" : "text-slate-700"
                  }`}
                >
                  #{selectedDriverId}
                </span>
                <ChevronDownIcon
                  className={`w-4 h-4 ${
                    isDarkMode ? "text-slate-500" : "text-slate-500"
                  }`}
                />
              </button>

              {showDriverMenu && (
                <div
                  className={`absolute right-0 mt-2 w-48 sm:w-56 rounded-lg shadow-lg border py-1 ${
                    isDarkMode
                      ? "bg-slate-800 border-slate-700"
                      : "bg-white border-slate-200"
                  }`}
                >
                  {drivers.map((driver) => (
                    <button
                      key={driver.truck_id}
                      onClick={() => {
                        onDriverChange(driver.truck_id);
                        setShowDriverMenu(false);
                      }}
                      className={`w-full px-4 py-2 text-left text-sm hover:bg-opacity-50 flex items-center justify-between ${
                        selectedDriverId === driver.truck_id
                          ? isDarkMode
                            ? "bg-blue-900/50 text-blue-300"
                            : "bg-blue-50 text-blue-600"
                          : isDarkMode
                            ? "text-slate-300 hover:bg-slate-700"
                            : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span>Truck #{driver.truck_id}</span>
                      <span
                        className={`text-xs ${
                          isDarkMode ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        {driver.truck_id === 2
                          ? "Aina Alexa Imene"
                          : "David Temilade"}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* DRIVER MODE BUTTON */}
            {userRole === "driver" && (
              <button
                onClick={() => onNavigate("driver-view")}
                className="hidden sm:flex px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition items-center gap-2"
              >
                <TruckIcon className="w-4 h-4" />
                <span>Driver Mode</span>
              </button>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className={`relative p-2 rounded-lg transition ${
                  isDarkMode
                    ? "text-slate-400 hover:text-white hover:bg-slate-800"
                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                }`}
              >
                <BellIcon className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-blue-500 rounded-full"></span>
              </button>

              {showNotifications && (
                <div
                  className={`absolute right-0 mt-2 w-80 rounded-lg shadow-lg border py-2 ${
                    isDarkMode
                      ? "bg-slate-800 border-slate-700"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <div
                    className={`px-4 py-2 border-b ${
                      isDarkMode ? "border-slate-700" : "border-slate-200"
                    }`}
                  >
                    <h3
                      className={`text-sm font-medium ${
                        isDarkMode ? "text-white" : "text-slate-900"
                      }`}
                    >
                      Notifications
                    </h3>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    <div
                      className={`px-4 py-3 hover:bg-opacity-50 ${
                        isDarkMode ? "hover:bg-slate-700" : "hover:bg-slate-50"
                      }`}
                    >
                      <p
                        className={`text-sm ${
                          isDarkMode ? "text-white" : "text-slate-900"
                        }`}
                      >
                        Truck #2 arrived at destination
                      </p>
                      <p
                        className={`text-xs mt-1 ${
                          isDarkMode ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        2 minutes ago
                      </p>
                    </div>
                    <div
                      className={`px-4 py-3 hover:bg-opacity-50 ${
                        isDarkMode ? "hover:bg-slate-700" : "hover:bg-slate-50"
                      }`}
                    >
                      <p
                        className={`text-sm ${
                          isDarkMode ? "text-white" : "text-slate-900"
                        }`}
                      >
                        Route optimization completed
                      </p>
                      <p
                        className={`text-xs mt-1 ${
                          isDarkMode ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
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
              className={`hidden sm:block px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                userRole === "admin"
                  ? "bg-blue-50 text-blue-600 border border-blue-200"
                  : isDarkMode
                    ? "bg-slate-800 text-slate-300 border border-slate-700"
                    : "bg-slate-100 text-slate-600 border border-slate-200"
              }`}
            >
              {userRole === "admin" ? "Admin" : "Driver"}
            </button>

            {/* User menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className={`flex items-center gap-2 p-1 rounded-lg transition ${
                  isDarkMode ? "hover:bg-slate-800" : "hover:bg-slate-100"
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 flex items-center justify-center shadow-sm">
                  <UserCircleIcon className="w-5 h-5 text-white" />
                </div>
              </button>

              {showUserMenu && (
                <div
                  className={`absolute right-0 mt-2 w-48 rounded-lg shadow-lg border py-1 ${
                    isDarkMode
                      ? "bg-slate-800 border-slate-700"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <button
                    className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 ${
                      isDarkMode
                        ? "text-slate-300 hover:bg-slate-700"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <UserCircleIcon
                      className={`w-4 h-4 ${
                        isDarkMode ? "text-slate-400" : "text-slate-500"
                      }`}
                    />
                    Profile
                  </button>
                  <button
                    className={`w-full px-4 py-2 text-left text-sm flex items-center gap-2 ${
                      isDarkMode
                        ? "text-slate-300 hover:bg-slate-700"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <Cog6ToothIcon
                      className={`w-4 h-4 ${
                        isDarkMode ? "text-slate-400" : "text-slate-500"
                      }`}
                    />
                    Settings
                  </button>
                  <div
                    className={`border-t my-1 ${
                      isDarkMode ? "border-slate-700" : "border-slate-200"
                    }`}
                  ></div>
                  <button
                    className={`w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-opacity-50 flex items-center gap-2 ${
                      isDarkMode ? "hover:bg-slate-700" : "hover:bg-slate-50"
                    }`}
                  >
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
