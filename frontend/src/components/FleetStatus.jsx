import { useState } from "react";
import { TruckIcon } from "@heroicons/react/24/outline";

export default function FleetStatus({
  routes,
  selectedDriverId,
  onSelectDriver,
}) {
  const [filter, setFilter] = useState("all");

  const getStatus = (truckId) => {
    const statuses = {
      2: { status: "active", driver: "David Temilade", eta: "15 min" },
      3: { status: "idle", driver: "Aina Alexa Imene", eta: "—" },
    };
    return (
      statuses[truckId] || { status: "active", driver: "Unknown", eta: "—" }
    );
  };

  const filteredRoutes =
    filter === "all"
      ? routes
      : routes.filter((r) => getStatus(r.truck_id).status === filter);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Fleet Status
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Real-time vehicle tracking and status
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filter === "all"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter("active")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filter === "active"
                  ? "bg-green-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setFilter("idle")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filter === "idle"
                  ? "bg-slate-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Idle
            </button>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-200">
        {filteredRoutes.map((route) => {
          const { status, driver, eta } = getStatus(route.truck_id);
          const isSelected = route.truck_id === selectedDriverId;

          return (
            <button
              key={route.truck_id}
              onClick={() => onSelectDriver(route.truck_id)}
              className={`w-full p-4 text-left transition ${
                isSelected
                  ? "bg-blue-50 border-l-4 border-blue-600"
                  : "hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-4">
                <div
                  className={`p-2 rounded-lg ${
                    status === "active" ? "bg-green-100" : "bg-slate-100"
                  }`}
                >
                  <TruckIcon
                    className={`w-5 h-5 ${
                      status === "active" ? "text-green-600" : "text-slate-500"
                    }`}
                  />
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-900">
                      Truck #{route.truck_id}
                    </span>
                    {status === "active" ? (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                        Active
                      </span>
                    ) : (
                      <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                        Idle
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-slate-500">{driver}</span>
                    <span className="text-xs text-slate-300">•</span>
                    <span className="text-xs text-slate-500">
                      Load: {route.load}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-sm text-slate-900 font-medium">
                    {eta}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {route.stops?.length - 2} stops
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
