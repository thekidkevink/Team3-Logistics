import { useState, useEffect } from "react";
import {
  ExclamationTriangleIcon,
  ArrowUturnLeftIcon,
  MapIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";

export default function DeviationAlert({
  isVisible,
  message,
  attemptsLeft,
  onDismiss,
  onReroute,
  severity = "warning",
}) {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (!isVisible) return;

    // Auto-dismiss after 5 seconds
    const timer = setTimeout(() => {
      if (onDismiss) onDismiss();
    }, 5000);

    // Countdown timer
    const interval = setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [isVisible, onDismiss]);

  if (!isVisible) return null;

  const getSeverityStyles = () => {
    switch (severity) {
      case "error":
        return {
          bg: "bg-red-50",
          border: "border-red-200",
          icon: "text-red-600",
          title: "text-red-800",
          message: "text-red-600",
        };
      case "warning":
        return {
          bg: "bg-amber-50",
          border: "border-amber-200",
          icon: "text-amber-600",
          title: "text-amber-800",
          message: "text-amber-600",
        };
      default:
        return {
          bg: "bg-blue-50",
          border: "border-blue-200",
          icon: "text-blue-600",
          title: "text-blue-800",
          message: "text-blue-600",
        };
    }
  };

  const styles = getSeverityStyles();

  return (
    <div
      className={`fixed top-20 right-4 w-96 z-50 ${styles.bg} border ${styles.border} rounded-xl shadow-lg overflow-hidden`}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-full ${styles.bg} ${styles.icon}`}>
            <ExclamationTriangleIcon className="w-6 h-6" />
          </div>

          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h3 className={`font-semibold ${styles.title}`}>
                {severity === "error"
                  ? "Critical Deviation"
                  : "Route Deviation"}
              </h3>
              <button
                onClick={onDismiss}
                className="p-1 hover:bg-white rounded-full transition"
              >
                <XMarkIcon className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <p className={`text-sm mt-1 ${styles.message}`}>
              {message || "You have strayed from the planned route"}
            </p>

            {attemptsLeft !== undefined && (
              <p className="text-xs text-slate-500 mt-2">
                Attempts remaining: {attemptsLeft} of 3
              </p>
            )}

            <div className="flex gap-2 mt-3">
              <button
                onClick={onReroute}
                className="flex-1 px-3 py-2 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition flex items-center justify-center gap-1"
              >
                <ArrowUturnLeftIcon className="w-3 h-3" />
                Reroute
              </button>
              <button
                onClick={onDismiss}
                className="flex-1 px-3 py-2 bg-white text-slate-700 text-xs font-medium rounded-lg border border-slate-200 hover:bg-slate-50 transition"
              >
                Dismiss
              </button>
            </div>

            {/* Progress bar for auto-dismiss */}
            <div className="mt-3 h-1 bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-1000 ${
                  severity === "error" ? "bg-red-500" : "bg-amber-500"
                }`}
                style={{ width: `${(countdown / 5) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
