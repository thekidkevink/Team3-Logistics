import { metersToKm } from "../utils/formatters";

export default function TruckSelector({
  routes,
  selectedTruckId,
  onSelectTruck,
}) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/6 p-5 backdrop-blur-xl">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white">
          Dispatch Assignments
        </h2>
        <p className="text-sm text-slate-400">
          Select a truck to inspect its current route.
        </p>
      </div>

      <div className="space-y-3">
        {routes.map((route) => {
          const active = route.truck_id === selectedTruckId;
          const stopCount = Math.max((route.stops?.length || 0) - 2, 0);

          return (
            <button
              key={route.truck_id}
              onClick={() => onSelectTruck(route.truck_id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                active
                  ? "border-cyan-400/60 bg-cyan-400/10 shadow-[0_0_0_1px_rgba(34,211,238,0.15)]"
                  : "border-white/10 bg-slate-900/30 hover:border-white/20 hover:bg-slate-900/50"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-semibold text-white">
                  Truck {route.truck_id}
                </span>
                <span className="rounded-full bg-white/8 px-3 py-1 text-xs text-slate-300">
                  {metersToKm(route.distance_m)} km
                </span>
              </div>
              <div className="mt-3 flex gap-3 text-sm text-slate-400">
                <span>Load: {route.load}</span>
                <span>Stops: {stopCount}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
