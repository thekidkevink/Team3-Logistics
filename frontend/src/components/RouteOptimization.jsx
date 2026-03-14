import { MapPinIcon, ArrowPathIcon } from "@heroicons/react/24/outline";

export default function RouteOptimization({ route, nextStop, remainingStops }) {
  if (!route) return null;

  const completedStops =
    route.stops?.filter(
      (_, index) => index === 0 || index === route.stops.length - 1 || false,
    ).length || 0;

  const totalStops = route.stops?.length || 0;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Route Optimization
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            AI-powered route sequencing
          </p>
        </div>
        <button className="p-2 rounded-lg hover:bg-slate-100 transition">
          <ArrowPathIcon className="w-5 h-5 text-slate-500" />
        </button>
      </div>

      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-slate-500">Progress</span>
          <span className="text-slate-900 font-medium">
            {completedStops}/{totalStops} stops
          </span>
        </div>
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full"
            style={{ width: `${(completedStops / totalStops) * 100}%` }}
          />
        </div>
      </div>

      {/* Next stop highlight */}
      {nextStop && (
        <div className="mb-6 p-4 rounded-lg bg-blue-50 border border-blue-200">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-blue-100">
              <MapPinIcon className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-blue-600 font-medium mb-1">
                NEXT STOP
              </p>
              <p className="text-sm font-medium text-slate-900">
                {nextStop.location_name}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Demand: {nextStop.demand}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stop list */}
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {route.stops?.map((stop, index) => {
          const isDepot = index === 0 || index === route.stops.length - 1;
          const isNext =
            nextStop && stop.location_name === nextStop.location_name;

          return (
            <div
              key={index}
              className={`flex items-center gap-3 p-3 rounded-lg ${
                isNext ? "bg-blue-50" : "hover:bg-slate-50"
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                  isDepot
                    ? "bg-slate-200 text-slate-600"
                    : isNext
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-700"
                }`}
              >
                {index + 1}
              </div>
              <div className="flex-1">
                <p className="text-sm text-slate-900">{stop.location_name}</p>
                <p className="text-xs text-slate-500">Demand: {stop.demand}</p>
              </div>
              {isDepot && (
                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-full">
                  Depot
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
