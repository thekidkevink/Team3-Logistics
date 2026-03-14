import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import { makeDisplayName } from "../utils/formatters";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

export default function MapPanel({ selectedRoute, location, liveLeg }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const userMarkerRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [17.0784, -22.5752],
      zoom: 11.8,
      pitch: 45,
      bearing: -18,
      antialias: true,
    });

    map.addControl(new mapboxgl.NavigationControl(), "top-right");

    map.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
        showUserHeading: true,
      }),
      "top-right",
    );

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedRoute) return;

    const assignedCoordinates =
      selectedRoute.stops?.map((stop) => [stop.longitude, stop.latitude]) || [];

    const bounds = new mapboxgl.LngLatBounds();
    assignedCoordinates.forEach((coord) => bounds.extend(coord));

    const render = () => {
      if (map.getLayer("assigned-route-line"))
        map.removeLayer("assigned-route-line");
      if (map.getSource("assigned-route-source"))
        map.removeSource("assigned-route-source");

      if (map.getLayer("live-leg-line")) map.removeLayer("live-leg-line");
      if (map.getSource("live-leg-source")) map.removeSource("live-leg-source");

      document.querySelectorAll(".stop-dot").forEach((el) => el.remove());

      map.addSource("assigned-route-source", {
        type: "geojson",
        data: {
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: assignedCoordinates,
          },
        },
      });

      map.addLayer({
        id: "assigned-route-line",
        type: "line",
        source: "assigned-route-source",
        paint: {
          "line-color": "#38bdf8",
          "line-width": 4,
          "line-opacity": 0.35,
        },
      });

      if (liveLeg?.geometry?.coordinates?.length) {
        liveLeg.geometry.coordinates.forEach((coord) => bounds.extend(coord));

        map.addSource("live-leg-source", {
          type: "geojson",
          data: {
            type: "Feature",
            geometry: liveLeg.geometry,
          },
        });

        map.addLayer({
          id: "live-leg-line",
          type: "line",
          source: "live-leg-source",
          paint: {
            "line-color": "#8b5cf6",
            "line-width": 6,
            "line-opacity": 0.95,
          },
        });
      }

      selectedRoute.stops?.forEach((stop, index) => {
        const el = document.createElement("div");
        el.className = "stop-dot";
        el.innerText = String(index + 1);

        new mapboxgl.Marker(el)
          .setLngLat([stop.longitude, stop.latitude])
          .setPopup(
            new mapboxgl.Popup({ offset: 12 }).setHTML(
              `<strong>${makeDisplayName(stop.location_name)}</strong><br/>Demand: ${stop.demand}`,
            ),
          )
          .addTo(map);
      });

      if (!bounds.isEmpty()) {
        map.fitBounds(bounds, { padding: 80, maxZoom: 14 });
      }
    };

    if (!map.isStyleLoaded()) {
      map.once("load", render);
    } else {
      render();
    }
  }, [selectedRoute, liveLeg]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !location) return;

    const lngLat = [location.longitude, location.latitude];

    if (!userMarkerRef.current) {
      const el = document.createElement("div");
      el.className = "live-dot";

      userMarkerRef.current = new mapboxgl.Marker(el)
        .setLngLat(lngLat)
        .setPopup(new mapboxgl.Popup({ offset: 12 }).setText("You are here"))
        .addTo(map);
    } else {
      userMarkerRef.current.setLngLat(lngLat);
    }
  }, [location]);

  return (
    <div className="rounded-3xl border border-white/10 bg-white/6 p-4 backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Live Navigation Map
          </h2>
          <p className="text-sm text-slate-400">
            Cyan = assigned dispatch route, Violet = best route from your GPS to
            the next stop.
          </p>
        </div>
      </div>

      <div className="h-[620px] overflow-hidden rounded-3xl border border-white/10">
        <div ref={mapContainerRef} className="h-full w-full" />
      </div>
    </div>
  );
}
