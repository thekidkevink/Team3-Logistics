import { useState, useEffect } from "react";
import {
  PlayIcon,
  PauseIcon,
  StopIcon,
  ArrowPathIcon,
  TruckIcon,
  MapIcon,
} from "@heroicons/react/24/outline";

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
}) {
  const [speed, setSpeed] = useState(50);

  const handleSpeedChange = (e) => {
    const newSpeed = parseInt(e.target.value);
    setSpeed(newSpeed);
    onSpeedChange(newSpeed);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 bg-blue-600 text-white">
        <div className="flex items-center gap-2">
          <TruckIcon className="w-5 h-5" />
          <h3 className="font-medium">Simulation Controls</h3>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Progress bar */}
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

        {/* Stop progress */}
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
                className={`flex-1 h-2 rounded-full ${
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

        {/* Current stop indicator */}
        {currentStop && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-xs text-green-600 font-medium">CURRENT STOP</p>
            <p className="text-sm text-slate-900 mt-1">
              {currentStop.location_name.split(",")[0]}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Demand: {currentStop.demand}
            </p>
          </div>
        )}

        {/* Speed control */}
        <div>
          <label className="block text-sm text-slate-600 mb-2">
            Speed: {speed} km/h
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

        {/* Control buttons */}
        <div className="flex gap-2">
          {!isRunning ? (
            <button
              onClick={onStart}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center justify-center gap-2"
            >
              <PlayIcon className="w-4 h-4" />
              Start
            </button>
          ) : (
            <button
              onClick={onPause}
              className="flex-1 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition flex items-center justify-center gap-2"
            >
              <PauseIcon className="w-4 h-4" />
              Pause
            </button>
          )}
          <button
            onClick={onStop}
            className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center justify-center gap-2"
          >
            <StopIcon className="w-4 h-4" />
            Stop
          </button>
          {/* // Add this button to the control buttons section */}
          <button
            onClick={onWrongTurn}
            disabled={!isRunning}
            className="w-full px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <MapIcon className="w-4 h-4" />
            Take Wrong Turn
          </button>
        </div>

        {/* Simulation status */}
        <div className="text-xs text-slate-500 text-center">
          {isRunning ? "Simulation running" : "Simulation stopped"}
        </div>
      </div>
    </div>
  );
}
