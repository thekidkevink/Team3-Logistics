import { useMemo, useState } from "react";
import {
  PlayIcon,
  PauseIcon,
  StopIcon,
  TruckIcon,
  MapIcon,
  ArrowPathIcon,
  SignalIcon,
} from "@heroicons/react/24/outline";

function getStatusStyles(phase) {
  switch (phase) {
    case "running":
      return "bg-green-50 text-green-700 border-green-200";
    case "paused":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "off-route":
      return "bg-red-50 text-red-700 border-red-200";
    case "rerouting":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "completed":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    default:
      return "bg-slate-50 text-slate-700 border-slate-200";
  }
}

export default function SimulationControls({
  isRunning,
  onStart,
  onPause,
  onStop,
  onSpeedChange,
  progress,
  onWrongTurn,
  visitedStops,
  totalStops,
  currentStop,
  status,
  isSimulated,
  locationError,
}) {
  const [speed, setSpeed] = useState(50);

  const handleSpeedChange = (e) => {
    const newSpeed = parseInt(e.target.value, 10);
    setSpeed(newSpeed);
    onSpeedChange(newSpeed);
  };

  const hasStarted = progress > 0 || visitedStops.length > 0;
  const isPaused = status?.phase === "paused";
  const actionLabel = isPaused ? "Resume" : "Start";
  const ActionIcon = isPaused ? ArrowPathIcon : PlayIcon;

  const latestStops = useMemo(
    () => [...visitedStops].slice(-3).reverse(),
    [visitedStops],
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 bg-blue-600 text-white">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TruckIcon className="w-5 h-5" />
            <h3 className="font-medium">Simulation Controls</h3>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/15">
              <SignalIcon className="w-3.5 h-3.5" />
              {isSimulated ? "Simulation Feed" : "GPS Feed"}
            </span>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div
          className={`rounded-lg border px-3 py-3 ${getStatusStyles(status?.phase)}`}
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wide">
              {status?.label || "Idle"}
            </p>
            <p className="text-xs">{Math.round(progress)}%</p>
          </div>
          <p className="text-sm mt-1">
            {status?.message || "Simulation is ready to start."}
          </p>
        </div>

        {locationError && !isSimulated && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {locationError}
          </div>
        )}

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-600">Route Progress</span>
            <span className="font-medium text-slate-900">
              {Math.round(progress)}%
            </span>
          </div>
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-600">Stops Completed</span>
            <span className="font-medium text-slate-900">
              {visitedStops.length} / {totalStops}
            </span>
          </div>

          <div className="flex gap-1">
            {Array.from({ length: totalStops }).map((_, i) => (
              <div
                key={i}
                className={`flex-1 h-2 rounded-full transition-colors ${
                  i < visitedStops.length
                    ? "bg-green-500"
                    : i === visitedStops.length && currentStop
                      ? "bg-blue-500 animate-pulse"
                      : "bg-slate-200"
                }`}
              />
            ))}
          </div>
        </div>

        {currentStop && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-xs text-green-700 font-semibold uppercase tracking-wide">
              Current Stop
            </p>
            <p className="text-sm text-slate-900 mt-1">
              {currentStop.location_name.split(",")[0]}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Demand: {currentStop.demand}
            </p>
          </div>
        )}

        {latestStops.length > 0 && (
          <div className="rounded-lg border border-slate-200 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
              Recently Visited
            </p>
            <div className="space-y-1">
              {latestStops.map((stop, index) => (
                <p key={`${stop}-${index}`} className="text-sm text-slate-700">
                  • {stop}
                </p>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm text-slate-600 mb-2">
            Simulation Speed: {speed} km/h
          </label>
          <input
            type="range"
            min="10"
            max="120"
            step="10"
            value={speed}
            onChange={handleSpeedChange}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-slate-400 mt-1">
            <span>Slow</span>
            <span>Fast</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {!isRunning ? (
            <button
              onClick={onStart}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center justify-center gap-2"
            >
              <ActionIcon className="w-4 h-4" />
              {actionLabel}
            </button>
          ) : (
            <button
              onClick={onPause}
              className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition flex items-center justify-center gap-2"
            >
              <PauseIcon className="w-4 h-4" />
              Pause
            </button>
          )}

          <button
            onClick={onStop}
            disabled={!hasStarted && !isRunning}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <StopIcon className="w-4 h-4" />
            Stop
          </button>

          <button
            onClick={onWrongTurn}
            disabled={!isRunning}
            className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <MapIcon className="w-4 h-4" />
            Wrong Turn
          </button>
        </div>

        <div className="text-xs text-slate-500 text-center">
          {isRunning
            ? "The truck is actively moving along the route."
            : isPaused
              ? "The simulation is paused at its current position."
              : "The truck is currently not moving."}
        </div>
      </div>
    </div>
  );
}
