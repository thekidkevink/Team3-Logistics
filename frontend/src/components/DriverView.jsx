import { useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import DriverNavigationPanel from "./DriverNavigationPanel";
import MapPanel from "./MapPanel";

export default function DriverView({
  isOpen,
  onClose,
  selectedRoute,
  location,
  liveLeg,
  nextStop,
  remainingStops,
  onArriveAtStop,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-white">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-white border-b border-slate-200 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-900">
            Driver Navigation
          </h1>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 transition"
          >
            <XMarkIcon className="w-6 h-6 text-slate-600" />
          </button>
        </div>
      </div>

      {/* Split view */}
      <div className="h-full pt-16 flex">
        {/* Map - 70% width */}
        <div className="w-[70%] h-full">
          <MapPanel
            selectedRoute={selectedRoute}
            location={location}
            liveLeg={liveLeg}
            nextStop={nextStop}
            reorderedRemainingStops={remainingStops}
          />
        </div>

        {/* Navigation panel - 30% width */}
        <div className="w-[30%] h-full overflow-y-auto border-l border-slate-200">
          <DriverNavigationPanel
            liveLeg={liveLeg}
            nextStop={nextStop}
            location={location}
            onArriveAtStop={onArriveAtStop}
            remainingStops={remainingStops}
          />
        </div>
      </div>
    </div>
  );
}
