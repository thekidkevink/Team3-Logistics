import { useEffect, useMemo, useState } from "react";
import DashboardShell from "./components/DashboardShell";
import StatsStrip from "./components/StatsStrip";
import TruckSelector from "./components/TruckSelector";
import RouteStopsPanel from "./components/RouteStopsPanel";
import LiveNavigationCard from "./components/LiveNavigationCard";
import MapPanel from "./components/MapPanel";
import useLiveLocation from "./hooks/useLiveLocation";

function getNextStopFromRoute(route) {
  if (!route?.stops?.length || route.stops.length < 2) return null;
  return route.stops[1];
}

export default function App() {
  const [data, setData] = useState(null);
  const [selectedTruckId, setSelectedTruckId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [liveLeg, setLiveLeg] = useState(null);

  const { location, locationError, permissionState } = useLiveLocation();

  useEffect(() => {
    async function loadRoutes() {
      try {
        setLoading(true);

        const response = await fetch("/routes.json");
        if (!response.ok) throw new Error("Failed to load routes.json");

        const text = await response.text();
        if (!text.trim()) throw new Error("routes.json is empty");

        const json = JSON.parse(text);
        setData(json);

        if (json.routes?.length) {
          setSelectedTruckId(json.routes[0].truck_id);
        }
      } catch (err) {
        setError(err.message || "Unable to load route data");
      } finally {
        setLoading(false);
      }
    }

    loadRoutes();
  }, []);

  const selectedRoute = useMemo(() => {
    if (!data?.routes || selectedTruckId == null) return null;
    return (
      data.routes.find((route) => route.truck_id === selectedTruckId) || null
    );
  }, [data, selectedTruckId]);

  const nextStop = useMemo(
    () => getNextStopFromRoute(selectedRoute),
    [selectedRoute],
  );

  useEffect(() => {
    async function fetchLiveLeg() {
      if (!location || !nextStop || !import.meta.env.VITE_MAPBOX_ACCESS_TOKEN)
        return;

      const coordinates = `${location.longitude},${location.latitude};${nextStop.longitude},${nextStop.latitude}`;
      const url = `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coordinates}?access_token=${import.meta.env.VITE_MAPBOX_ACCESS_TOKEN}&geometries=geojson&overview=full&steps=true`;

      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Failed to fetch live Mapbox route");

        const json = await response.json();
        const route = json.routes?.[0];
        if (!route) throw new Error("No Mapbox route returned");

        const instructions =
          route.legs?.flatMap((leg) =>
            (leg.steps || [])
              .map((step) => step.maneuver?.instruction)
              .filter(Boolean),
          ) || [];

        setLiveLeg({
          distance_m: route.distance,
          distance_km: (route.distance / 1000).toFixed(2),
          duration_s: route.duration,
          duration_min: (route.duration / 60).toFixed(1),
          geometry: route.geometry,
          instructions,
        });
      } catch {
        setLiveLeg(null);
      }
    }

    fetchLiveLeg();
  }, [location, nextStop]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center text-slate-200">
        Loading dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center px-6 text-center text-rose-300">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="grid min-h-screen place-items-center text-slate-200">
        No route data available.
      </div>
    );
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <StatsStrip summary={data.summary} />

        <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
          <div className="space-y-6">
            <TruckSelector
              routes={data.routes}
              selectedTruckId={selectedTruckId}
              onSelectTruck={setSelectedTruckId}
            />

            <LiveNavigationCard
              location={location}
              locationError={locationError}
              permissionState={permissionState}
              nextStop={nextStop}
              liveLeg={liveLeg}
            />

            <RouteStopsPanel route={selectedRoute} />
          </div>

          <div>
            <MapPanel
              selectedRoute={selectedRoute}
              location={location}
              liveLeg={liveLeg}
            />
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
