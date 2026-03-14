import { formatCoords, makeDisplayName } from "../utils/formatters";

export default function LiveNavigationCard({
  location,
  locationError,
  permissionState,
  nextStop,
  liveLeg,
}) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/6 p-5 backdrop-blur-xl">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-white">
          Live Driver Guidance
        </h2>
        <p className="text-sm text-slate-400">
          Uses your browser GPS to show where you are and where to go next.
        </p>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/8 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-emerald-300">
            Current Location
          </div>
          {location ? (
            <>
              <div className="mt-2 text-white">
                {formatCoords(location.latitude, location.longitude)}
              </div>
              <div className="mt-1 text-sm text-slate-300">
                Accuracy: {Math.round(location.accuracy ?? 0)} m
              </div>
            </>
          ) : (
            <div className="mt-2 text-sm text-slate-300">
              Waiting for live GPS...
            </div>
          )}
          <div className="mt-2 text-xs text-slate-400">
            Permission: {permissionState}
          </div>
          {locationError && (
            <div className="mt-2 text-sm text-rose-300">{locationError}</div>
          )}
        </div>

        <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/8 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-cyan-300">
            Next Stop
          </div>
          <div className="mt-2 text-white">
            {nextStop
              ? makeDisplayName(nextStop.location_name)
              : "No next stop"}
          </div>
          {nextStop && (
            <div className="mt-1 text-sm text-slate-300">
              {nextStop.location_name}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-violet-400/20 bg-violet-400/8 p-4">
          <div className="text-xs uppercase tracking-[0.18em] text-violet-300">
            Best Route Right Now
          </div>
          {liveLeg ? (
            <>
              <div className="mt-2 flex flex-wrap gap-4 text-white">
                <span>{liveLeg.distance_km} km</span>
                <span>{liveLeg.duration_min} min</span>
              </div>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-300">
                {liveLeg.instructions.slice(0, 4).map((step, idx) => (
                  <li key={`${step}-${idx}`}>{step}</li>
                ))}
              </ul>
            </>
          ) : (
            <div className="mt-2 text-sm text-slate-300">
              Waiting for GPS and route calculation...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
