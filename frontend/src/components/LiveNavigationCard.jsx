import { formatCoords, makeDisplayName } from "../utils/formatters";

function congestionLabel(summary) {
  if (!summary) return "Unknown";
  const severe = summary.severe || 0;
  const heavy = summary.heavy || 0;
  const moderate = summary.moderate || 0;
  if (severe > 0 || heavy > 3) return "High";
  if (moderate > 0 || heavy > 0) return "Moderate";
  return "Low";
}

function RouteOptionCard({ title, route, selected, onClick, highlight }) {
  if (!route) return null;
  const congestion = congestionLabel(route.congestion_summary);

  return (
    <button
      onClick={onClick}
      className={`w-full rounded-2xl border p-4 text-left transition ${
        selected
          ? "border-[#C41E3A]/60 bg-[#C41E3A]/10 shadow-[0_0_30px_rgba(196,30,58,0.3)]"
          : "border-white/10 bg-slate-900/25 hover:border-[#C41E3A]/30 hover:bg-[#C41E3A]/5"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {highlight && <span className="text-[#FFCD00]">⭐</span>}
          <span className="text-sm font-semibold text-white">{title}</span>
        </div>
        <div className="rounded-full bg-[#C41E3A]/20 px-3 py-1 text-xs text-white border border-[#C41E3A]/30">
          {route.duration_min} min
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3 text-sm text-slate-300">
        <div>
          <div className="text-xs text-slate-500">Distance</div>
          <div>{route.distance_km} km</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Traffic</div>
          <div className={congestion === "High" ? "text-[#C41E3A]" : ""}>
            {congestion}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Closures</div>
          <div className={route.closure_count > 0 ? "text-[#C41E3A]" : ""}>
            {route.closure_count || 0}
          </div>
        </div>
      </div>
    </button>
  );
}

export default function LiveNavigationCard({
  location,
  locationError,
  permissionState,
  nextStop,
  liveLeg,
  displayedLiveRoute,
  alternativeRoutes,
  remainingStopsCount,
  isChoosingNextStop,
  onMarkStopComplete,
  onResetStops,
  selectedAlternativeId,
  onSelectAlternative,
}) {
  return (
    <div className="rounded-3xl border border-[#C41E3A]/20 bg-gradient-to-br from-[#002F6C]/10 via-[#C41E3A]/5 to-[#009A44]/10 p-5 backdrop-blur-xl shadow-[0_0_50px_rgba(196,30,58,0.1)]">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <span className="text-[#C41E3A]">🚛</span>
          Live Driver Guidance
        </h2>
        <p className="text-sm text-slate-400">
          GPS + traffic‑aware routing with alternative comparison.
        </p>
      </div>

      <div className="space-y-4">
        {/* Current location card */}
        <div className="rounded-2xl border border-[#009A44]/30 bg-[#009A44]/5 p-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#009A44]">
            <span>📍</span> Current Location
          </div>
          {location ? (
            <>
              <div className="mt-2 font-mono text-white">
                {formatCoords(location.latitude, location.longitude)}
              </div>
              <div className="mt-1 flex items-center gap-2 text-sm text-slate-300">
                <span>Accuracy: {Math.round(location.accuracy ?? 0)} m</span>
                <span className="text-slate-500">•</span>
                <span>Permission: {permissionState}</span>
              </div>
            </>
          ) : (
            <div className="mt-2 text-sm text-slate-300">
              Waiting for live GPS...
            </div>
          )}
          {locationError && (
            <div className="mt-2 text-sm text-[#C41E3A]">{locationError}</div>
          )}
        </div>

        {/* Next stop card */}
        <div className="rounded-2xl border border-[#FFCD00]/30 bg-[#FFCD00]/5 p-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#FFCD00]">
            <span>⏱️</span> Next Stop
          </div>

          {isChoosingNextStop ? (
            <div className="mt-2 text-sm text-slate-300">
              Calculating best next stop from your live location...
            </div>
          ) : nextStop ? (
            <>
              <div className="mt-2 text-white font-semibold">
                {makeDisplayName(nextStop.location_name)}
              </div>
              <div className="mt-1 text-sm text-slate-300">
                {nextStop.location_name}
              </div>
              <div className="mt-2 text-xs text-[#FFCD00]">
                Remaining stops: {remainingStopsCount}
              </div>
            </>
          ) : (
            <div className="mt-2 text-sm text-slate-300">
              No remaining assigned stops.
            </div>
          )}
        </div>

        {/* AI Overview – emphasized with red */}
        {liveLeg && (
          <div className="relative rounded-2xl border border-[#C41E3A]/40 bg-gradient-to-br from-[#C41E3A]/20 to-[#002F6C]/20 p-5 backdrop-blur-sm">
            <div className="absolute -top-2 left-4 flex items-center gap-1 rounded-full bg-[#C41E3A] px-3 py-1 text-xs font-medium text-white shadow-lg">
              <span>⚡</span> AI Overview
            </div>
            <div className="mt-3 text-sm leading-6 text-slate-100">
              {liveLeg.ai_overview}
            </div>
          </div>
        )}

        {liveLeg ? (
          <>
            {/* Current selected route summary */}
            <div className="rounded-2xl border border-[#002F6C]/30 bg-[#002F6C]/10 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white flex items-center gap-2">
                  <span className="text-[#C41E3A]">➡️</span> Selected Route
                </span>
                <div className="flex gap-3 text-sm text-slate-300">
                  <span>{displayedLiveRoute?.distance_km} km</span>
                  <span className="text-[#C41E3A]">
                    {displayedLiveRoute?.duration_min} min
                  </span>
                  <span>
                    Traffic:{" "}
                    <span
                      className={
                        congestionLabel(
                          displayedLiveRoute?.congestion_summary,
                        ) === "High"
                          ? "text-[#C41E3A]"
                          : ""
                      }
                    >
                      {congestionLabel(displayedLiveRoute?.congestion_summary)}
                    </span>
                  </span>
                </div>
              </div>
              {!!displayedLiveRoute?.notifications?.length && (
                <div className="mt-2 flex items-center gap-1 text-xs text-[#FFCD00]">
                  <span>⚠️</span> Provider notices available.
                </div>
              )}
            </div>

            {/* Alternatives */}
            <div>
              <div className="mb-2 text-sm font-semibold text-white">
                Alternatives
              </div>
              <div className="space-y-3">
                <RouteOptionCard
                  title="Best Route"
                  route={liveLeg}
                  selected={selectedAlternativeId === liveLeg.id}
                  onClick={() => onSelectAlternative(liveLeg.id)}
                  highlight
                />
                {alternativeRoutes.map((route, index) => (
                  <RouteOptionCard
                    key={route.id}
                    title={`Alternative ${index + 1}`}
                    route={route}
                    selected={selectedAlternativeId === route.id}
                    onClick={() => onSelectAlternative(route.id)}
                  />
                ))}
              </div>
            </div>

            {/* Instructions preview */}
            <div>
              <div className="mb-2 text-sm font-semibold text-white">
                Instruction Preview
              </div>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
                {(displayedLiveRoute?.instructions || [])
                  .slice(0, 4)
                  .map((step, idx) => (
                    <li key={idx} className="marker:text-[#C41E3A]">
                      {step}
                    </li>
                  ))}
              </ul>
            </div>

            {/* Action buttons */}
            <div className="flex gap-3">
              <button
                onClick={onMarkStopComplete}
                className="rounded-xl bg-[#009A44] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#007A30] shadow-lg hover:shadow-[0_0_30px_rgba(0,154,68,0.3)]"
              >
                ✓ Mark Stop Complete
              </button>
              <button
                onClick={onResetStops}
                className="rounded-xl border border-[#C41E3A]/30 bg-[#C41E3A]/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#C41E3A]/20"
              >
                ↻ Reset Completed
              </button>
            </div>
          </>
        ) : (
          <div className="mt-2 text-sm text-slate-300">
            Waiting for GPS and route calculation...
          </div>
        )}
      </div>
    </div>
  );
}
