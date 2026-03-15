import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import { makeDisplayName } from "../utils/formatters";
import { ArrowsPointingOutIcon } from "@heroicons/react/24/outline";

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

export default function MapPanel({
  selectedRoute,
  location,
  liveLeg,
  nextStop,
  reorderedRemainingStops,
  actualRouteStops = null,
  actualRouteGeometry = null,
  optimizedRouteStops = null,
  optimizedRouteGeometry = null,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const [mapInitialized, setMapInitialized] = useState(false);

  const isCompareMode = actualRouteStops?.length && optimizedRouteStops?.length;

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    if (!mapboxgl.accessToken) {
      console.error("Mapbox access token is missing");
      return;
    }

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/dark-v11",
      center: [17.0784, -22.5752],
      zoom: 11,
      pitch: 0,
      bearing: 0,
    });

    map.addControl(
      new mapboxgl.NavigationControl({
        visualizePitch: true,
        showZoom: true,
        showCompass: true,
      }),
      "top-right",
    );

    map.addControl(new mapboxgl.FullscreenControl(), "top-right");

    map.on("load", () => {
      setMapInitialized(true);
    });

    map.on("error", (e) => {
      console.error("Map error:", e);
    });

    mapRef.current = map;

    return () => {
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

  const clearMapArtifacts = (map) => {
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    ["route-assigned", "route-live", "route-actual", "route-optimized"].forEach(
      (id) => {
        if (map.getLayer(id)) map.removeLayer(id);
        if (map.getSource(id)) map.removeSource(id);
      },
    );
  };

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;

    const coordinates = [];

    if (isCompareMode) {
      actualRouteStops?.forEach((stop) => {
        if (stop.longitude != null && stop.latitude != null) {
          coordinates.push([stop.longitude, stop.latitude]);
        }
      });

      optimizedRouteStops?.forEach((stop) => {
        if (stop.longitude != null && stop.latitude != null) {
          coordinates.push([stop.longitude, stop.latitude]);
        }
      });
    } else {
      if (selectedRoute?.stops) {
        selectedRoute.stops.forEach((stop) => {
          coordinates.push([stop.longitude, stop.latitude]);
        });
      }

      if (location) {
        coordinates.push([location.longitude, location.latitude]);
      }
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

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapInitialized) return;

    clearMapArtifacts(map);

    if (isCompareMode) {
      if (actualRouteGeometry?.coordinates?.length) {
        map.addSource("route-actual", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: actualRouteGeometry,
          },
        });

        map.addLayer({
          id: "route-actual",
          type: "line",
          source: "route-actual",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": "#3b82f6",
            "line-width": 5,
            "line-opacity": 0.8,
          },
        });
      }

      if (optimizedRouteGeometry?.coordinates?.length) {
        map.addSource("route-optimized", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: optimizedRouteGeometry,
          },
        });

        map.addLayer({
          id: "route-optimized",
          type: "line",
          source: "route-optimized",
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": "#22c55e",
            "line-width": 5,
            "line-opacity": 0.8,
            "line-dasharray": [2, 1],
          },
        });
      }

      actualRouteStops?.forEach((stop, index) => {
        const el = document.createElement("div");
        el.className = "custom-marker";

        const markerInner = document.createElement("div");
        markerInner.className =
          "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium border-2 bg-blue-600 border-blue-300 text-white shadow-lg";
        markerInner.textContent = index + 1;

        el.appendChild(markerInner);

        const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
          <div style="font-family: Inter, sans-serif;">
            <strong style="color: #f8fafc; font-size: 14px;">Actual #${index + 1}</strong>
            <br/>
            <span style="color: #cbd5e1; font-size: 12px;">${makeDisplayName(stop.location_name)}</span>
          </div>
        `);

        const marker = new mapboxgl.Marker(el)
          .setLngLat([stop.longitude, stop.latitude])
          .setPopup(popup)
          .addTo(map);

        markersRef.current.push(marker);
      });

      optimizedRouteStops?.forEach((stop, index) => {
        const el = document.createElement("div");
        el.className = "custom-marker";

        const markerInner = document.createElement("div");
        markerInner.className =
          "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium border-2 bg-green-600 border-green-300 text-white shadow-lg";
        markerInner.textContent = index + 1;

        el.appendChild(markerInner);

        const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
          <div style="font-family: Inter, sans-serif;">
            <strong style="color: #f8fafc; font-size: 14px;">Optimized #${index + 1}</strong>
            <br/>
            <span style="color: #cbd5e1; font-size: 12px;">${makeDisplayName(stop.location_name)}</span>
          </div>
        `);

        const marker = new mapboxgl.Marker(el)
          .setLngLat([stop.longitude, stop.latitude])
          .setPopup(popup)
          .addTo(map);

        markersRef.current.push(marker);
      });

      handleRecenter();
      return;
    }

    if (!selectedRoute) return;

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

    selectedRoute.stops.forEach((stop, index) => {
      const isDepot = index === 0 || index === selectedRoute.stops.length - 1;
      const isNextStop =
        nextStop &&
        stop.location_name === nextStop.location_name &&
        stop.latitude === nextStop.latitude &&
        stop.longitude === nextStop.longitude;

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

      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div style="font-family: Inter, sans-serif;">
          <strong style="color: #f8fafc; font-size: 14px;">${makeDisplayName(stop.location_name)}</strong>
          <br/>
          <span style="color: #94a3b8; font-size: 12px;">Demand: ${stop.demand ?? "N/A"}</span>
          ${isDepot ? '<br/><span style="color: #a78bfa; font-size: 11px;">Depot</span>' : ""}
        </div>
      `);

      const marker = new mapboxgl.Marker(el)
        .setLngLat([stop.longitude, stop.latitude])
        .setPopup(popup)
        .addTo(map);

      markersRef.current.push(marker);
    });

    if (liveLeg?.geometry?.coordinates?.length && liveLeg.instructions) {
      liveLeg.instructions.forEach((instruction, idx) => {
        if (
          instruction.includes("Turn") ||
          instruction.includes("Merge") ||
          instruction.includes("Exit")
        ) {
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

    handleRecenter();
  }, [
    selectedRoute,
    liveLeg,
    nextStop,
    mapInitialized,
    actualRouteStops,
    actualRouteGeometry,
    optimizedRouteStops,
    optimizedRouteGeometry,
    isCompareMode,
  ]);

  useEffect(() => {
    if (isCompareMode) return;

    const map = mapRef.current;
    if (!map || !location) return;

    const lngLat = [location.longitude, location.latitude];

    if (!userMarkerRef.current) {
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
  }, [location, isCompareMode]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-medium text-slate-900">
            {isCompareMode ? "Actual vs Optimized Map" : "Live Map View"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isCompareMode
              ? "Blue = actual route, Green = optimized route"
              : location
                ? "Live tracking active"
                : "Waiting for GPS..."}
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
