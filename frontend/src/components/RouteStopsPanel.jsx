import { useState } from "react";
import { makeDisplayName } from "../utils/formatters";

export default function RouteStopsPanel({
  route,
  nextStop,
  completedStopKeys,
  reorderedRemainingStops,
}) {
  const [activeTab, setActiveTab] = useState("dispatch");

  if (!route) return null;

  const liveRankMap = new Map();
  (reorderedRemainingStops || []).forEach((stop, index) => {
    const key = `${stop.location_name}-${stop.latitude}-${stop.longitude}`;
    liveRankMap.set(key, index + 1);
  });

  const displayedStops = route.stops?.filter((stop, index) => {
    if (activeTab === "dispatch") return true;
    const isDepot = index === 0 || index === route.stops.length - 1;
    if (isDepot) return false;
    const stopKey = `${route.truck_id}-${stop.location_name}-${index}`;
    return !completedStopKeys.includes(stopKey);
  });

  return (
    <div className="rounded-3xl border border-[#009A44]/30 bg-gradient-to-br from-[#009A44]/5 to-[#FFCD00]/5 p-5 backdrop-blur-xl">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <span className="text-[#FFCD00]">📋</span>
          Stop Sequence
        </h2>
        <div className="mt-2 flex gap-2 border-b border-white/10">
          <button
            onClick={() => setActiveTab("dispatch")}
            className={`pb-2 text-sm font-medium transition relative ${
              activeTab === "dispatch"
                ? "text-[#C41E3A] border-b-2 border-[#C41E3A]"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Dispatch Order
          </button>
          <button
            onClick={() => setActiveTab("live")}
            className={`pb-2 text-sm font-medium transition relative ${
              activeTab === "live"
                ? "text-[#FFCD00] border-b-2 border-[#FFCD00]"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Live Priority
          </button>
        </div>
      </div>

      <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
        {displayedStops.map((stop, index) => {
          const originalIndex = route.stops.findIndex(
            (s) =>
              s.location_name === stop.location_name &&
              s.latitude === stop.latitude &&
              s.longitude === stop.longitude,
          );
          const isDepot =
            originalIndex === 0 || originalIndex === route.stops.length - 1;
          const stopKey = `${route.truck_id}-${stop.location_name}-${originalIndex}`;
          const isCompleted = completedStopKeys.includes(stopKey);
          const isNext =
            nextStop &&
            !isDepot &&
            stop.location_name === nextStop.location_name &&
            stop.latitude === nextStop.latitude &&
            stop.longitude === nextStop.longitude;

          const liveRankKey = `${stop.location_name}-${stop.latitude}-${stop.longitude}`;
          const liveRank = liveRankMap.get(liveRankKey);

          return (
            <div
              key={`${stop.location_name}-${originalIndex}`}
              className={`flex gap-3 rounded-2xl border p-3 transition ${
                isNext
                  ? "border-[#C41E3A]/40 bg-[#C41E3A]/10 shadow-[0_0_20px_rgba(196,30,58,0.2)]"
                  : isCompleted
                    ? "border-[#009A44]/30 bg-[#009A44]/10"
                    : "border-white/8 bg-slate-900/25 hover:border-[#C41E3A]/20"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  isCompleted
                    ? "bg-[#009A44] text-white"
                    : isNext
                      ? "bg-[#C41E3A] text-white shadow-[0_0_15px_rgba(196,30,58,0.5)]"
                      : "bg-gradient-to-br from-[#002F6C] to-[#C41E3A] text-white"
                }`}
              >
                {activeTab === "dispatch"
                  ? originalIndex + 1
                  : liveRank || originalIndex + 1}
              </div>
              <div>
                <div className="font-medium text-white">
                  {makeDisplayName(stop.location_name)}
                </div>
                <div className="text-sm text-slate-400">
                  {stop.location_name}
                </div>
                <div className="mt-1 flex flex-wrap gap-2 text-xs">
                  <span className="text-[#FFCD00]">Demand: {stop.demand}</span>
                  {isDepot && <span className="text-[#002F6C]">🏢 Depot</span>}
                  {isNext && (
                    <span className="text-[#C41E3A]">👉 Next stop</span>
                  )}
                  {isCompleted && (
                    <span className="text-[#009A44]">✓ Completed</span>
                  )}
                  {liveRank &&
                    activeTab === "live" &&
                    !isDepot &&
                    !isCompleted && (
                      <span className="text-[#FFCD00]">
                        ⭐ Live rank: {liveRank}
                      </span>
                    )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
