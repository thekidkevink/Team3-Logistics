import { useState, useEffect, useRef } from "react";
import {
  ChevronRightIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  ArrowPathIcon,
  PhoneIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import NavigationService from "../services/NavigationService";

export default function DriverNavigationPanel({
  liveLeg,
  nextStop,
  location,
  onArriveAtStop,
  remainingStops,
}) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [arrivalAlert, setArrivalAlert] = useState(false);
  const [distanceToNext, setDistanceToNext] = useState(null);
  const [timeToNext, setTimeToNext] = useState(null);
  const proximityAlerted = useRef(false);
  const arrivalAlerted = useRef(false);

  // Initialize voice
  useEffect(() => {
    NavigationService.initVoice();
    setVoiceEnabled(NavigationService.voiceEnabled);
  }, []);

  // Calculate distance to next stop
  useEffect(() => {
    if (!location || !nextStop) return;

    const R = 6371e3; // Earth's radius in meters
    const φ1 = (location.latitude * Math.PI) / 180;
    const φ2 = (nextStop.latitude * Math.PI) / 180;
    const Δφ = ((nextStop.latitude - location.latitude) * Math.PI) / 180;
    const Δλ = ((nextStop.longitude - location.longitude) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // in meters

    setDistanceToNext(distance);

    // Estimate time based on average speed of 50 km/h
    const timeMinutes = (distance / 1000 / 50) * 60;
    setTimeToNext(timeMinutes);

    // Proximity alerts
    if (distance < 500 && !proximityAlerted.current) {
      // 500 meters away
      NavigationService.speakInstruction(
        `You are 500 meters from ${nextStop.location_name.split(",")[0]}. Prepare to arrive.`,
        "high",
      );
      proximityAlerted.current = true;
    }

    if (distance < 100 && !arrivalAlerted.current) {
      // 100 meters away
      NavigationService.speakInstruction(
        `You have arrived at ${nextStop.location_name.split(",")[0]}.`,
        "high",
      );
      setArrivalAlert(true);
      arrivalAlerted.current = true;
    }

    if (distance > 600) {
      // Reset alerts when moving away
      proximityAlerted.current = false;
      arrivalAlerted.current = false;
      setArrivalAlert(false);
    }
  }, [location, nextStop]);

  // Speak next instruction when step changes
  useEffect(() => {
    if (!liveLeg?.instructions?.length || !voiceEnabled) return;

    const instructions = liveLeg.instructions;
    if (currentStepIndex < instructions.length) {
      const instruction = instructions[currentStepIndex];

      // Add distance context if available
      if (distanceToNext) {
        const distanceKm = (distanceToNext / 1000).toFixed(1);
        NavigationService.speakInstruction(
          `In ${distanceKm} kilometers, ${instruction}`,
          "normal",
        );
      } else {
        NavigationService.speakInstruction(instruction, "normal");
      }
    }
  }, [currentStepIndex, liveLeg, voiceEnabled, distanceToNext]);

  // Handle arriving at stop
  const handleArriveAtStop = () => {
    NavigationService.speakInstruction(
      `Great job! Please complete your delivery at ${nextStop?.location_name.split(",")[0]}.`,
      "high",
    );
    onArriveAtStop();
    setCurrentStepIndex(0);
    proximityAlerted.current = false;
    arrivalAlerted.current = false;
    setArrivalAlert(false);
  };

  // Toggle voice
  const toggleVoice = () => {
    const enabled = NavigationService.toggleVoice();
    setVoiceEnabled(enabled);

    if (enabled) {
      NavigationService.speakInstruction("Voice guidance enabled", "high");
    }
  };

  // Repeat last instruction
  const repeatInstruction = () => {
    if (liveLeg?.instructions?.[currentStepIndex]) {
      NavigationService.speakInstruction(
        liveLeg.instructions[currentStepIndex],
        "high",
      );
    }
  };

  // Move to next instruction
  const nextInstruction = () => {
    if (
      liveLeg?.instructions &&
      currentStepIndex < liveLeg.instructions.length - 1
    ) {
      setCurrentStepIndex((prev) => prev + 1);
    }
  };

  if (!liveLeg || !nextStop) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <p className="text-slate-500 text-center">No active navigation</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header with voice controls */}
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Navigation</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleVoice}
              className="p-2 rounded-lg hover:bg-white transition"
              title={voiceEnabled ? "Mute voice" : "Enable voice"}
            >
              {voiceEnabled ? (
                <SpeakerWaveIcon className="w-5 h-5 text-blue-600" />
              ) : (
                <SpeakerXMarkIcon className="w-5 h-5 text-slate-400" />
              )}
            </button>
            <button
              onClick={repeatInstruction}
              className="p-2 rounded-lg hover:bg-white transition"
              title="Repeat instruction"
            >
              <ArrowPathIcon className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Next stop info */}
      <div className="p-4 bg-blue-50 border-b border-blue-200">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-blue-100">
            <ChevronRightIcon className="w-5 h-5 text-blue-600" />
          </div>
          <div className="flex-1">
            <p className="text-xs text-blue-600 font-medium">NEXT STOP</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">
              {nextStop.location_name.split(",")[0]}
            </p>
            {distanceToNext !== null && (
              <div className="flex items-center gap-4 mt-2 text-sm">
                <span className="text-slate-600">
                  {distanceToNext < 1000
                    ? `${Math.round(distanceToNext)} m`
                    : `${(distanceToNext / 1000).toFixed(1)} km`}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-600">
                  {timeToNext < 1 ? "< 1 min" : `${Math.round(timeToNext)} min`}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Arrival alert */}
      {arrivalAlert && (
        <div className="p-4 bg-green-50 border-b border-green-200">
          <div className="flex items-center gap-3">
            <ExclamationTriangleIcon className="w-5 h-5 text-green-600" />
            <div className="flex-1">
              <p className="text-sm font-medium text-green-800">
                You have arrived at your destination
              </p>
            </div>
            <button
              onClick={handleArriveAtStop}
              className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition"
            >
              Complete Stop
            </button>
          </div>
        </div>
      )}

      {/* Current instruction */}
      <div className="p-6">
        <div className="mb-4">
          <p className="text-xs text-slate-500 mb-2">CURRENT INSTRUCTION</p>
          <p className="text-lg font-medium text-slate-900">
            {liveLeg.instructions?.[currentStepIndex] || "Follow the route"}
          </p>
        </div>

        {/* Instruction list */}
        {liveLeg.instructions && (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {liveLeg.instructions.map((instruction, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-3 p-2 rounded-lg ${
                  idx === currentStepIndex ? "bg-blue-50" : ""
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                    idx === currentStepIndex
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {idx + 1}
                </div>
                <p
                  className={`text-sm ${
                    idx === currentStepIndex
                      ? "text-slate-900 font-medium"
                      : "text-slate-500"
                  }`}
                >
                  {instruction}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Next instruction button */}
        {currentStepIndex < (liveLeg.instructions?.length || 0) - 1 && (
          <button
            onClick={nextInstruction}
            className="mt-4 w-full px-4 py-3 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-200 transition flex items-center justify-center gap-2"
          >
            Next Instruction
            <ChevronRightIcon className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Emergency/SOS button */}
      <div className="p-4 border-t border-slate-200 bg-slate-50">
        <button className="w-full px-4 py-3 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition flex items-center justify-center gap-2">
          <PhoneIcon className="w-4 h-4" />
          Emergency Support
        </button>
      </div>
    </div>
  );
}
