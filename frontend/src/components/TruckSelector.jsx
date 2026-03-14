import { metersToKm } from "../utils/formatters";

// Driver names with Namibian influence
const driverNames = {
  2: "Johannes /Kharuxab",
  3: "Ndapona Amutse",
};

export default function TruckSelector({
  routes,
  selectedTruckId,
  onSelectTruck,
}) {
  return (
    <div className="rounded-3xl border border-[#002F6C]/30 bg-gradient-to-br from-[#002F6C]/10 to-[#C41E3A]/5 p-5 backdrop-blur-xl">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <span className="text-[#C41E3A]">👥</span>
          Driver Assignments
        </h2>
        <p className="text-sm text-slate-400">
          Select a driver to inspect their route.
        </p>
      </div>

      <div className="space-y-3">
        {routes.map((route) => {
          const active = route.truck_id === selectedTruckId;
          const stopCount = Math.max((route.stops?.length || 0) - 2, 0);
          const driverName =
            driverNames[route.truck_id] || `Driver ${route.truck_id}`;

          return (
            <button
              key={route.truck_id}
              onClick={() => onSelectTruck(route.truck_id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                active
                  ? "border-[#C41E3A]/60 bg-[#C41E3A]/10 shadow-[0_0_30px_rgba(196,30,58,0.2)]"
                  : "border-white/10 bg-slate-900/30 hover:border-[#C41E3A]/30 hover:bg-[#C41E3A]/5"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-semibold text-white">
                  {driverName}
                </span>
                <span className="rounded-full bg-[#009A44]/20 px-3 py-1 text-xs text-white border border-[#009A44]/30">
                  {metersToKm(route.distance_m)} km
                </span>
              </div>
              <div className="mt-3 flex gap-3 text-sm text-slate-400">
                <span className="flex items-center gap-1">
                  <span className="text-[#FFCD00]">📦</span> Load: {route.load}
                </span>
                <span className="flex items-center gap-1">
                  <span className="text-[#C41E3A]">📍</span> Stops: {stopCount}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
