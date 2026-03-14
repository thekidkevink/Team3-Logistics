import { useState } from "react";
import {
  ArrowPathIcon,
  CheckCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";

export default function OptimizationResults({
  isOptimizing,
  originalRoute,
  optimizedRoute,
  onApplyOptimization,
}) {
  const [showComparison, setShowComparison] = useState(false);

  if (!originalRoute) return null;

  if (isOptimizing) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8">
        <div className="flex flex-col items-center justify-center">
          <ArrowPathIcon className="w-8 h-8 text-blue-600 animate-spin mb-4" />
          <p className="text-slate-600">Optimizing route with Mapbox...</p>
        </div>
      </div>
    );
  }

  if (!optimizedRoute) return null;

  const comparison = {
    originalDistance: (originalRoute.distance_m / 1000).toFixed(1),
    optimizedDistance: (optimizedRoute.distance / 1000).toFixed(1),
    distanceSaved: (
      (originalRoute.distance_m - optimizedRoute.distance) /
      1000
    ).toFixed(1),
    percentImprovement: (
      ((originalRoute.distance_m - optimizedRoute.distance) /
        originalRoute.distance_m) *
      100
    ).toFixed(1),
    isImproved: optimizedRoute.distance < originalRoute.distance_m,
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-200">
        <h3 className="text-lg font-medium text-slate-900 mb-2">
          Optimization Results
        </h3>
        <div
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
            comparison.isImproved
              ? "bg-green-100 text-green-700"
              : "bg-amber-100 text-amber-700"
          }`}
        >
          {comparison.isImproved ? (
            <CheckCircleIcon className="w-4 h-4" />
          ) : (
            <XCircleIcon className="w-4 h-4" />
          )}
          <span>
            {comparison.isImproved
              ? `${comparison.percentImprovement}% improvement`
              : "No improvement found"}
          </span>
        </div>
      </div>

      <div className="p-6">
        {/* Comparison stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="p-4 bg-slate-50 rounded-lg">
            <p className="text-xs text-slate-500 mb-1">Original Distance</p>
            <p className="text-xl font-semibold text-slate-900">
              {comparison.originalDistance} km
            </p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg">
            <p className="text-xs text-green-600 mb-1">Optimized Distance</p>
            <p className="text-xl font-semibold text-green-700">
              {comparison.optimizedDistance} km
            </p>
          </div>
        </div>

        {comparison.isImproved && (
          <>
            <div className="mb-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-500">Distance Saved</span>
                <span className="text-green-600 font-medium">
                  {comparison.distanceSaved} km
                </span>
              </div>
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500 rounded-full"
                  style={{
                    width: `${Math.min(100, comparison.percentImprovement)}%`,
                  }}
                />
              </div>
            </div>

            {/* Reordered stops */}
            {optimizedRoute.waypoints && (
              <div className="mb-6">
                <h4 className="text-sm font-medium text-slate-900 mb-3">
                  Optimized Stop Order
                </h4>
                <div className="space-y-2">
                  {optimizedRoute.waypoints.map((waypoint, idx) => {
                    const originalIndex = waypoint.waypoint_index;
                    const stop = originalRoute.stops[originalIndex];

                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-2 bg-slate-50 rounded-lg"
                      >
                        <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs">
                          {idx + 1}
                        </div>
                        <span className="text-sm text-slate-700 flex-1">
                          {stop.location_name.split(",")[0]}
                        </span>
                        {originalIndex === 0 ||
                        originalIndex === originalRoute.stops.length - 1 ? (
                          <span className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded">
                            Depot
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Demand: {stop.demand}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Apply button */}
            <button
              onClick={() => onApplyOptimization(optimizedRoute)}
              className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
            >
              Apply Optimized Route
            </button>
          </>
        )}

        {!comparison.isImproved && (
          <p className="text-center text-slate-500 py-4">
            The current route is already optimal.
          </p>
        )}
      </div>
    </div>
  );
}
