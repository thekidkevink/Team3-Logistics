import { makeDisplayName } from "../utils/formatters";

export default function RouteStopsPanel({ route }) {
  if (!route) return null;

  return (
    <div className="rounded-3xl border border-white/10 bg-white/6 p-5 backdrop-blur-xl">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white">
          Assigned Stop Sequence
        </h2>
        <p className="text-sm text-slate-400">
          Optimized stop order for the selected truck.
        </p>
      </div>

      <div className="space-y-3">
        {route.stops?.map((stop, index) => (
          <div
            key={`${stop.location_name}-${index}`}
            className="flex gap-3 rounded-2xl border border-white/8 bg-slate-900/25 p-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-violet-500 text-sm font-bold text-slate-950">
              {index + 1}
            </div>
            <div>
              <div className="font-medium text-white">
                {makeDisplayName(stop.location_name)}
              </div>
              <div className="text-sm text-slate-400">{stop.location_name}</div>
              <div className="mt-1 text-xs text-cyan-300">
                Demand: {stop.demand}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
