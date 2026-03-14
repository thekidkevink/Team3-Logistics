import {
  MapPinIcon,
  ClockIcon,
  SignalIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";

export default function LiveTrackingCard({ location, nextStop, liveLeg }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <h2 className="text-lg font-semibold text-slate-900 mb-4">
        Live Tracking
      </h2>

      <div className="space-y-4">
        {/* Current location */}
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-lg bg-green-100">
              <MapPinIcon className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-green-600 font-medium">
                CURRENT LOCATION
              </p>
              <p className="text-sm text-slate-900 mt-1">
                {location
                  ? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`
                  : "Waiting for GPS..."}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2">
              <SignalIcon className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-500">
                Accuracy: {location ? `${Math.round(location.accuracy)}m` : "—"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ClockIcon className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-500">
                Updated: {location ? "now" : "—"}
              </span>
            </div>
          </div>
        </div>

        {/* Next destination */}
        {nextStop && (
          <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <ArrowRightIcon className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-blue-600 font-medium">
                  NEXT DESTINATION
                </p>
                <p className="text-sm text-slate-900 mt-1">
                  {nextStop.location_name}
                </p>
                {liveLeg && (
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-xs text-slate-500">
                      {liveLeg.distance_km} km
                    </span>
                    <span className="text-xs text-slate-300">•</span>
                    <span className="text-xs text-slate-500">
                      {liveLeg.duration_min} min
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Route summary */}
        {liveLeg && (
          <div className="p-4 rounded-lg bg-slate-50">
            <p className="text-xs text-slate-500 font-medium mb-2">
              ROUTE SUMMARY
            </p>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Distance</span>
                <span className="text-slate-900 font-medium">
                  {liveLeg.distance_km} km
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Duration</span>
                <span className="text-slate-900 font-medium">
                  {liveLeg.duration_min} min
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Traffic</span>
                <span
                  className={`font-medium ${
                    liveLeg.congestion_summary?.severe > 0
                      ? "text-red-600"
                      : liveLeg.congestion_summary?.heavy > 0
                        ? "text-amber-600"
                        : "text-green-600"
                  }`}
                >
                  {liveLeg.congestion_summary?.severe > 0
                    ? "Heavy"
                    : liveLeg.congestion_summary?.heavy > 0
                      ? "Moderate"
                      : "Light"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
