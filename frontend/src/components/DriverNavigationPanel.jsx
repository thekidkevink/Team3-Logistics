import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronRightIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  ArrowPathIcon,
  PhoneIcon,
  ExclamationTriangleIcon,
  PlayIcon,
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
  const [voiceEnabled, setVoiceEnabled] = useState(
    NavigationService.voiceEnabled,
  );
  const [voiceStarted, setVoiceStarted] = useState(
    NavigationService.voiceActivated,
  );
  const [arrivalAlert, setArrivalAlert] = useState(false);
  const [distanceToNext, setDistanceToNext] = useState(null);
  const [timeToNext, setTimeToNext] = useState(null);

  const proximityAlerted = useRef(false);
  const arrivalAlerted = useRef(false);

  // Track spoken instructions so each is only spoken once
  const spokenInstructionKeys = useRef(new Set());

  const currentInstruction = useMemo(() => {
    return liveLeg?.instructions?.[currentStepIndex] || "Follow the route";
  }, [liveLeg, currentStepIndex]);

  // Reset step and spoken history when route changes
  useEffect(() => {
    setCurrentStepIndex(0);
    spokenInstructionKeys.current.clear();
    proximityAlerted.current = false;
    arrivalAlerted.current = false;
    setArrivalAlert(false);
    NavigationService.resetLastSpoken();
  }, [liveLeg?.id, nextStop?.location_name]);

  // Calculate distance to next stop
  useEffect(() => {
    if (!location || !nextStop) return;

    const R = 6371e3;
    const φ1 = (location.latitude * Math.PI) / 180;
    const φ2 = (nextStop.latitude * Math.PI) / 180;
    const Δφ = ((nextStop.latitude - location.latitude) * Math.PI) / 180;
    const Δλ = ((nextStop.longitude - location.longitude) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    setDistanceToNext(distance);

    const timeMinutes = (distance / 1000 / 50) * 60;
    setTimeToNext(timeMinutes);

    if (!voiceStarted || !voiceEnabled) return;

    // Speak proximity warning once
    if (distance < 500 && !proximityAlerted.current) {
      NavigationService.speakInstruction(
        `You are approaching ${nextStop.location_name.split(",")[0]}. Prepare to arrive.`,
        "high",
        { dedupe: true },
      );
      proximityAlerted.current = true;
    }

    // Speak arrival once
    if (distance < 100 && !arrivalAlerted.current) {
      NavigationService.speakInstruction(
        `You have arrived at ${nextStop.location_name.split(",")[0]}.`,
        "high",
        { dedupe: true },
      );
      setArrivalAlert(true);
      arrivalAlerted.current = true;
    }

    if (distance > 600) {
      proximityAlerted.current = false;
      arrivalAlerted.current = false;
      setArrivalAlert(false);
    }
  }, [location, nextStop, voiceStarted, voiceEnabled]);

  // Speak current instruction only once after voice has been started manually
  useEffect(() => {
    if (!voiceStarted || !voiceEnabled) return;
    if (!liveLeg?.instructions?.length) return;
    if (!currentInstruction) return;

    const routeId = liveLeg?.id || "route";
    const stepKey = `${routeId}-${currentStepIndex}-${currentInstruction}`;

    if (spokenInstructionKeys.current.has(stepKey)) {
      return;
    }

    spokenInstructionKeys.current.add(stepKey);

    const spokenText =
      distanceToNext != null
        ? `Next instruction: ${currentInstruction}`
        : currentInstruction;

    NavigationService.speakInstruction(spokenText, "normal", {
      dedupe: true,
    });
  }, [
    currentStepIndex,
    currentInstruction,
    liveLeg,
    voiceStarted,
    voiceEnabled,
    distanceToNext,
  ]);

  const startVoiceGuidance = () => {
    const ok = NavigationService.initVoice();
    if (!ok) return;

    setVoiceStarted(true);
    setVoiceEnabled(true);

    if (currentInstruction) {
      NavigationService.speakInstruction(
        `Voice guidance started. ${currentInstruction}`,
        "high",
        { force: true, dedupe: false },
      );

      const routeId = liveLeg?.id || "route";
      const stepKey = `${routeId}-${currentStepIndex}-${currentInstruction}`;
      spokenInstructionKeys.current.add(stepKey);
    }
  };

  const handleArriveAtStop = () => {
    if (voiceStarted && voiceEnabled) {
      NavigationService.speakInstruction(
        `Great job. Complete your delivery at ${nextStop?.location_name.split(",")[0]}.`,
        "high",
        { force: true, dedupe: false },
      );
    }

    onArriveAtStop();
    setCurrentStepIndex(0);
    proximityAlerted.current = false;
    arrivalAlerted.current = false;
    setArrivalAlert(false);
    spokenInstructionKeys.current.clear();
    NavigationService.resetLastSpoken();
  };

  const toggleVoice = () => {
    if (!voiceStarted) return;

    const enabled = NavigationService.toggleVoice();
    setVoiceEnabled(enabled);
  };

  const repeatInstruction = () => {
    if (!voiceStarted || !voiceEnabled) return;
    if (!currentInstruction) return;

    NavigationService.speakInstruction(currentInstruction, "high", {
      force: true,
      dedupe: false,
    });
  };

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
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Navigation</h2>

          <div className="flex items-center gap-2">
            {!voiceStarted ? (
              <button
                onClick={startVoiceGuidance}
                className="px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition flex items-center gap-2"
                title="Start voice guidance"
              >
                <PlayIcon className="w-4 h-4" />
                Start Voice
              </button>
            ) : (
              <>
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
                  disabled={!voiceEnabled}
                >
                  <ArrowPathIcon
                    className={`w-5 h-5 ${
                      voiceEnabled ? "text-slate-600" : "text-slate-300"
                    }`}
                  />
                </button>
              </>
            )}
          </div>
        </div>

        {!voiceStarted && (
          <p className="text-xs text-slate-500 mt-3">
            Voice guidance will only start after the driver clicks Start Voice.
          </p>
        )}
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
            {currentInstruction}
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
