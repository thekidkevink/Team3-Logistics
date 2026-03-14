import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import { makeDisplayName } from "../utils/formatters";
import { ArrowsPointingOutIcon } from "@heroicons/react/24/outline";

// IMPORTANT: Set the token before any map operations
mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

export default function MapPanel({
  selectedRoute,
  location,
  liveLeg,
  nextStop,
  reorderedRemainingStops,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const [mapInitialized, setMapInitialized] = useState(false);

  // Initialize map only once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Check if token exists
    if (!mapboxgl.accessToken) {
      console.error("Mapbox access token is missing");
      return;
    }

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [17.0784, -22.5752], // Windhoek coordinates
      zoom: 11,
      pitch: 0,
      bearing: 0,
    });

    // Add navigation control
    map.addControl(
      new mapboxgl.NavigationControl({
        visualizePitch: true,
        showZoom: true,
        showCompass: true,
      }),
      "top-right",
    );

    // Add fullscreen control
    map.addControl(new mapboxgl.FullscreenControl(), "top-right");

    // Wait for map to load
    map.on("load", () => {
      console.log("Map loaded successfully");
      setMapInitialized(true);
    });

    map.on("error", (e) => {
      console.error("Map error:", e);
    });

    mapRef.current = map;

    return () => {
      // Clean up markers
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Recenter map to show all stops and current location
  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map || !selectedRoute) return;

    const coordinates = [];

    // Add all stops
    if (selectedRoute.stops) {
      selectedRoute.stops.forEach((stop) => {
        coordinates.push([stop.longitude, stop.latitude]);
      });
    }

    // Add current location if available
    if (location) {
      coordinates.push([location.longitude, location.latitude]);
    }

    if (coordinates.length === 0) return;

    const bounds = new mapboxgl.LngLatBounds();
    coordinates.forEach((coord) => bounds.extend(coord));

    map.fitBounds(bounds, {
      padding: 50,
      maxZoom: 14,
      duration: 1000,
    });
  };

  // Update markers and routes when data changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapInitialized || !selectedRoute) return;

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    // Clear existing layers and sources
    ["route-assigned", "route-live"].forEach((id) => {
      if (map.getLayer(id)) map.removeLayer(id);
      if (map.getSource(id)) map.removeSource(id);
    });

    // Add assigned route
    if (selectedRoute.stops && selectedRoute.stops.length > 1) {
      const routeCoordinates = selectedRoute.stops.map((stop) => [
        stop.longitude,
        stop.latitude,
      ]);

      map.addSource("route-assigned", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: routeCoordinates,
          },
        },
      });

      map.addLayer({
        id: "route-assigned",
        type: "line",
        source: "route-assigned",
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": "#3b82f6",
          "line-width": 3,
          "line-opacity": 0.6,
          "line-dasharray": [2, 1],
        },
      });
    }

    // Add live route if available
    if (liveLeg?.geometry?.coordinates?.length) {
      map.addSource("route-live", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: liveLeg.geometry,
        },
      });

      map.addLayer({
        id: "route-live",
        type: "line",
        source: "route-live",
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": "#ef4444",
          "line-width": 4,
          "line-opacity": 0.9,
        },
      });
    }

    // Add stop markers
    selectedRoute.stops.forEach((stop, index) => {
      const isDepot = index === 0 || index === selectedRoute.stops.length - 1;
      const isNextStop =
        nextStop &&
        stop.location_name === nextStop.location_name &&
        stop.latitude === nextStop.latitude &&
        stop.longitude === nextStop.longitude;

      // Create marker element
      const el = document.createElement("div");
      el.className = "custom-marker";

      const markerInner = document.createElement("div");
      markerInner.className = `w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium border-2 ${
        isNextStop
          ? "bg-green-500 border-white text-white shadow-lg"
          : isDepot
            ? "bg-purple-600 border-purple-300 text-white"
            : "bg-blue-600 border-blue-300 text-white"
      }`;
      markerInner.textContent = index + 1;

      el.appendChild(markerInner);

      // Create popup
      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div style="font-family: Inter, sans-serif;">
          <strong style="color: #f8fafc; font-size: 14px;">${makeDisplayName(stop.location_name)}</strong>
          <br/>
          <span style="color: #94a3b8; font-size: 12px;">Demand: ${stop.demand}</span>
          ${isDepot ? '<br/><span style="color: #a78bfa; font-size: 11px;">Depot</span>' : ""}
        </div>
      `);

      // Add marker to map
      const marker = new mapboxgl.Marker(el)
        .setLngLat([stop.longitude, stop.latitude])
        .setPopup(popup)
        .addTo(map);

      markersRef.current.push(marker);
    });

    // ===== TURN INDICATORS CODE - ADD THIS SECTION =====
    // Add turn indicators for live route
    if (liveLeg?.geometry?.coordinates?.length && liveLeg.instructions) {
      // Add small markers for turns
      liveLeg.instructions.forEach((instruction, idx) => {
        // Only add for major turns (skip straight instructions)
        if (
          instruction.includes("Turn") ||
          instruction.includes("Merge") ||
          instruction.includes("Exit")
        ) {
          // Get a point along the route for this instruction
          const coordIndex = Math.min(
            Math.floor(
              (idx / liveLeg.instructions.length) *
                liveLeg.geometry.coordinates.length,
            ),
            liveLeg.geometry.coordinates.length - 1,
          );
          const coord = liveLeg.geometry.coordinates[coordIndex];

          if (coord) {
            const el = document.createElement("div");
            el.className = "custom-marker";
            el.innerHTML = `<div class="w-5 h-5 rounded-full bg-amber-500 border-2 border-white flex items-center justify-center text-[10px] text-white font-bold shadow-lg">${idx + 1}</div>`;

            const marker = new mapboxgl.Marker(el)
              .setLngLat(coord)
              .setPopup(
                new mapboxgl.Popup({ offset: 25 }).setHTML(
                  `<div class="text-xs font-medium">${instruction}</div>`,
                ),
              )
              .addTo(map);

            markersRef.current.push(marker);
          }
        }
      });
    }

    // Recenter on first load of a new route
    if (selectedRoute) {
      handleRecenter();
    }
  }, [selectedRoute, liveLeg, nextStop, mapInitialized]);

  // Update user location marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !location) return;

    const lngLat = [location.longitude, location.latitude];

    if (!userMarkerRef.current) {
      // Create user location marker
      const el = document.createElement("div");
      el.className = "custom-marker";

      const dot = document.createElement("div");
      dot.className =
        "w-4 h-4 rounded-full bg-green-500 border-2 border-white shadow-lg live-pulse";
      el.appendChild(dot);

      const popup = new mapboxgl.Popup({ offset: 15 }).setHTML(`
        <div style="font-family: Inter, sans-serif;">
          <strong style="color: #f8fafc; font-size: 12px;">Current Location</strong>
          <br/>
          <span style="color: #94a3b8; font-size: 11px;">Accuracy: ${Math.round(location.accuracy)}m</span>
        </div>
      `);

      userMarkerRef.current = new mapboxgl.Marker(el)
        .setLngLat(lngLat)
        .setPopup(popup)
        .addTo(map);
    } else {
      userMarkerRef.current.setLngLat(lngLat);
    }
  }, [location]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-medium text-slate-900">Live Map View</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {location ? "Live tracking active" : "Waiting for GPS..."}
          </p>
        </div>
        <button
          onClick={handleRecenter}
          className="p-2 rounded-lg hover:bg-slate-100 transition"
          title="Recenter map"
        >
          <ArrowsPointingOutIcon className="w-4 h-4 text-slate-500" />
        </button>
      </div>
      <div
        ref={mapContainerRef}
        className="w-full h-[500px]"
        style={{ minHeight: "500px" }}
      />
    </div>
  );
}
