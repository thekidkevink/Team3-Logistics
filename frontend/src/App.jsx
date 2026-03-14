import { useEffect, useMemo, useState, useRef } from "react";
import Navbar from "./components/Navbar";
import QuickStats from "./components/QuickStats";
import FleetStatus from "./components/FleetStatus";
import RouteOptimization from "./components/RouteOptimization";
import LiveTrackingCard from "./components/LiveTrackingCard";
import MapPanel from "./components/MapPanel";
import DeviationAlert from "./components/DeviationAlert";
import DriverNavigationPanel from "./components/DriverNavigationPanel";
import DriverView from "./components/DriverView";
import SimulationService from "./services/SimulationService";
import SimulationControls from "./components/SimulationControls";
import OptimizationResults from "./components/OptimizationResults";
import RouteOptimizationService from "./services/RouteOptimizationService";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import useLiveLocation from "./hooks/useLiveLocation";
import { MapIcon } from "@heroicons/react/24/outline";

// Helper functions (these are NOT hooks, so they're fine outside component)
function getRemainingStops(route, completedStopKeys) {
  if (!route?.stops?.length) return [];
  return route.stops.filter((stop, index) => {
    const isDepot = index === 0 || index === route.stops.length - 1;
    if (isDepot) return false;
    const stopKey = `${route.truck_id}-${stop.location_name}-${index}`;
    return !completedStopKeys.includes(stopKey);
  });
}

function summarizeCongestion(annotation) {
  const congestion = annotation?.congestion || [];
  if (!congestion.length) {
    return { low: 0, moderate: 0, heavy: 0, severe: 0, unknown: 0 };
  }
  return congestion.reduce(
    (acc, item) => {
      const key = ["low", "moderate", "heavy", "severe"].includes(item)
        ? item
        : "unknown";
      acc[key] += 1;
      return acc;
    },
    { low: 0, moderate: 0, heavy: 0, severe: 0, unknown: 0 },
  );
}

function countClosures(annotation) {
  const closure = annotation?.closure || [];
  return Array.isArray(closure) ? closure.length : 0;
}

function buildAiOverview(bestRoute, alternativeRoutes) {
  if (!bestRoute) return "No live route explanation available.";
  const reasons = [];
  reasons.push(
    `Best route selected because it has the lowest ETA at ${bestRoute.duration_min} minutes.`,
  );
  const bestCongestion = bestRoute.congestion_summary || {
    low: 0,
    moderate: 0,
    heavy: 0,
    severe: 0,
  };
  if (bestCongestion.severe > 0 || bestCongestion.heavy > 0) {
    reasons.push(
      "Some congestion is still present on the selected route, but it remains the fastest available option.",
    );
  } else if (bestCongestion.moderate > 0) {
    reasons.push("Traffic on the selected route appears moderate.");
  } else {
    reasons.push("Traffic on the selected route appears low right now.");
  }
  if (bestRoute.closure_count > 0) {
    reasons.push(
      `The selected route includes ${bestRoute.closure_count} closure-related segment(s), so review navigation carefully.`,
    );
  }
  if (alternativeRoutes.length > 0) {
    const fastestAlt = alternativeRoutes[0];
    const diff = (fastestAlt.duration_min - bestRoute.duration_min).toFixed(1);
    if (Number(diff) > 0) {
      reasons.push(
        `The closest alternative is about ${diff} minute(s) slower than the selected route.`,
      );
    }
    const altHasMoreCongestion =
      (fastestAlt.congestion_summary?.heavy || 0) +
        (fastestAlt.congestion_summary?.severe || 0) >
      (bestCongestion.heavy || 0) + (bestCongestion.severe || 0);
    if (altHasMoreCongestion) {
      reasons.push(
        "Alternative routes show heavier congestion than the selected route.",
      );
    }
    if ((fastestAlt.closure_count || 0) > (bestRoute.closure_count || 0)) {
      reasons.push(
        "Alternative routes may contain more closure-affected segments.",
      );
    }
  }
  return reasons.join(" ");
}

// This is NOT a hook - it's a regular async function
async function fetchMapboxAlternatives(from, to, accessToken) {
  const coordinates = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  const url =
    `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coordinates}` +
    `?access_token=${accessToken}` +
    `&geometries=geojson` +
    `&overview=full` +
    `&steps=true` +
    `&alternatives=true` +
    `&annotations=duration,distance,speed,congestion,closure` +
    `&notifications=all` +
    `&depart_at=now`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch Mapbox routes");
  }

  const json = await response.json();
  const routes = json.routes || [];
  if (!routes.length) {
    throw new Error("No Mapbox routes returned");
  }

  return routes.map((route, index) => {
    const firstLeg = route.legs?.[0] || {};
    const annotation = firstLeg.annotation || {};
    const instructions =
      route.legs?.flatMap((leg) =>
        (leg.steps || [])
          .map((step) => step.maneuver?.instruction)
          .filter(Boolean),
      ) || [];

    const notifications =
      route.legs?.flatMap(
        (leg) => leg.notification || leg.notifications || [],
      ) || [];

    return {
      id: `route-${index}`,
      rank: index + 1,
      is_best: index === 0,
      distance_m: route.distance,
      distance_km: Number((route.distance / 1000).toFixed(2)),
      duration_s: route.duration,
      duration_min: Number((route.duration / 60).toFixed(1)),
      geometry: route.geometry,
      instructions,
      congestion_summary: summarizeCongestion(annotation),
      closure_count: countClosures(annotation),
      notifications,
    };
  });
}

export default function App() {
  const [data, setData] = useState(null);
  const [selectedTruckId, setSelectedTruckId] = useState(null);
  const [error, setError] = useState("");
  const [simulationRunning, setSimulationRunning] = useState(false);
  const [simulationProgress, setSimulationProgress] = useState(0);
  const [visitedStops, setVisitedStops] = useState([]);
  const [currentSimStop, setCurrentSimStop] = useState(null);
  const simulationRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState("dashboard");
  const [userRole, setUserRole] = useState("driver");
  const [liveLeg, setLiveLeg] = useState(null);
  const [alternativeRoutes, setAlternativeRoutes] = useState([]);
  const [nextStop, setNextStop] = useState(null);
  const [completedStopsByTruck, setCompletedStopsByTruck] = useState({});
  const [isChoosingNextStop, setIsChoosingNextStop] = useState(false);
  const [selectedAlternativeId, setSelectedAlternativeId] = useState(null);
  const [showDriverView, setShowDriverView] = useState(false);

  // Add these missing state variables
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizedRoute, setOptimizedRoute] = useState(null);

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

  // Start simulation
  const startSimulation = () => {
    if (!displayedLiveRoute || !displayedLiveRoute.geometry) {
      alert("No route available for simulation");
      return;
    }

    // Set route stops for proximity detection
    if (selectedRoute) {
      // Filter out depots for stop tracking
      const deliveryStops = selectedRoute.stops.filter(
        (_, index) => index !== 0 && index !== selectedRoute.stops.length - 1,
      );
      SimulationService.setRouteStops(deliveryStops);
    }

    // Start simulation
    simulationRef.current = SimulationService.startSimulation(
      displayedLiveRoute,
      (update) => {
        if (update.finished) {
          setSimulationRunning(false);
          setSimulationProgress(100);
          alert("Simulation complete! All stops visited.");
        } else if (update.deviationAlert) {
          // Show deviation alert
          setDeviationAlert({
            visible: true,
            message: update.message,
            attemptsLeft: update.attemptsLeft,
            severity: update.attemptsLeft <= 1 ? "error" : "warning",
          });

          // Speak the alert
          if ("speechSynthesis" in window) {
            const utterance = new SpeechSynthesisUtterance(update.message);
            utterance.rate = 1;
            window.speechSynthesis.speak(utterance);
          }
        } else if (update.reroutingAlert) {
          setDeviationAlert({
            visible: true,
            message: update.message,
            attemptsLeft: update.attemptsLeft,
            severity: "info",
          });
        } else {
          // Normal position update
          window.dispatchEvent(
            new CustomEvent("simulation-location-update", {
              detail: {
                latitude: update.latitude,
                longitude: update.longitude,
                accuracy: update.accuracy,
                speed: update.speed,
                heading: update.heading,
                timestamp: update.timestamp,
                isSimulated: true,
                deviation: update.deviation,
              },
            }),
          );

          setSimulationProgress(update.progress);

          if (update.currentStop) {
            setCurrentSimStop(update.currentStop);
            setVisitedStops((prev) => [
              ...prev,
              update.currentStop.location_name,
            ]);
            handleArriveAtStop();
          }
        }
      },
      50,
    );

    setSimulationRunning(true);
  };

  // Pause simulation
  const pauseSimulation = () => {
    SimulationService.pauseSimulation();
    setSimulationRunning(false);
  };

  // Stop simulation
  const stopSimulation = () => {
    SimulationService.stopSimulation();
    setSimulationRunning(false);
    setSimulationProgress(0);
    setVisitedStops([]);
    setCurrentSimStop(null);
  };

  // Change simulation speed
  const changeSimSpeed = (speed) => {
    if (simulationRef.current) {
      simulationRef.current.speed = speed;
    }
  };
  const [deviationAlert, setDeviationAlert] = useState({
    visible: false,
    message: "",
    attemptsLeft: 3,
    severity: "warning",
  });

  const completedStopKeys = useMemo(() => {
    if (!selectedTruckId) return [];
    return completedStopsByTruck[selectedTruckId] || [];
  }, [completedStopsByTruck, selectedTruckId]);

  const remainingStops = useMemo(() => {
    return getRemainingStops(selectedRoute, completedStopKeys);
  }, [selectedRoute, completedStopKeys]);

  useEffect(() => {
    setSelectedAlternativeId(null);
  }, [selectedTruckId, nextStop?.location_name]);

  useEffect(() => {
    async function chooseBestNextStop() {
      if (!location || !selectedRoute || !remainingStops.length) {
        setNextStop(null);
        setLiveLeg(null);
        setAlternativeRoutes([]);
        return;
      }

      const accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
      if (!accessToken) {
        setNextStop(null);
        setLiveLeg(null);
        setAlternativeRoutes([]);
        return;
      }

      setIsChoosingNextStop(true);

      try {
        const from = {
          latitude: location.latitude,
          longitude: location.longitude,
        };

        const candidateResults = await Promise.all(
          remainingStops.map(async (stop) => {
            const routes = await fetchMapboxAlternatives(
              from,
              stop,
              accessToken,
            );
            const bestCandidateRoute = routes[0];
            return {
              stop,
              bestRoute: bestCandidateRoute,
              alternatives: routes.slice(1),
              allRoutes: routes,
            };
          }),
        );

        candidateResults.sort(
          (a, b) => a.bestRoute.duration_s - b.bestRoute.duration_s,
        );
        const bestCandidate = candidateResults[0];

        setNextStop(bestCandidate.stop);
        setLiveLeg({
          ...bestCandidate.bestRoute,
          ai_overview: buildAiOverview(
            bestCandidate.bestRoute,
            bestCandidate.alternatives,
          ),
        });
        setAlternativeRoutes(bestCandidate.alternatives);
        setSelectedAlternativeId(bestCandidate.bestRoute.id);
      } catch (error) {
        console.error("Error choosing next stop:", error);
        setNextStop(null);
        setLiveLeg(null);
        setAlternativeRoutes([]);
      } finally {
        setIsChoosingNextStop(false);
      }
    }

    chooseBestNextStop();
  }, [location, selectedRoute, remainingStops]);

  const displayedLiveRoute = useMemo(() => {
    if (!liveLeg) return null;
    if (!selectedAlternativeId || selectedAlternativeId === liveLeg.id)
      return liveLeg;
    const selectedAlt = alternativeRoutes.find(
      (route) => route.id === selectedAlternativeId,
    );
    return selectedAlt || liveLeg;
  }, [liveLeg, alternativeRoutes, selectedAlternativeId]);

  const toggleRole = () => {
    setUserRole((prev) => (prev === "admin" ? "driver" : "admin"));
  };

  const handleNavigate = (view) => {
    setCurrentView(view);
    if (view === "driver-view") {
      setShowDriverView(true);
    } else {
      setShowDriverView(false);
    }
  };
  const handleWrongTurn = () => {
    if (simulationRef.current) {
      simulationRef.current.takeWrongTurn();
    }
  };

  const handleCloseDriverView = () => {
    setShowDriverView(false);
    setCurrentView("dashboard");
  };

  const handleArriveAtStop = () => {
    if (!selectedRoute || !nextStop) return;

    const nextStopIndex = selectedRoute.stops.findIndex(
      (stop, index) =>
        index !== 0 &&
        index !== selectedRoute.stops.length - 1 &&
        stop.location_name === nextStop.location_name &&
        stop.latitude === nextStop.latitude &&
        stop.longitude === nextStop.longitude,
    );

    if (nextStopIndex === -1) return;

    const stopKey = `${selectedRoute.truck_id}-${nextStop.location_name}-${nextStopIndex}`;

    setCompletedStopsByTruck((prev) => {
      const current = prev[selectedRoute.truck_id] || [];
      if (current.includes(stopKey)) return prev;

      return {
        ...prev,
        [selectedRoute.truck_id]: [...current, stopKey],
      };
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-slate-500">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-red-600">{error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-slate-500">No route data available.</div>
      </div>
    );
  }

  // Render different views based on currentView
  const renderContent = () => {
    switch (currentView) {
      case "fleet":
        return (
          <div className="p-8">
            <h2 className="text-2xl font-semibold text-slate-900 mb-6">
              Fleet Management
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.routes.map((route) => (
                <div
                  key={route.truck_id}
                  className="bg-white rounded-xl border border-slate-200 shadow-sm p-6"
                >
                  <h3 className="text-lg font-medium text-slate-900">
                    Truck #{route.truck_id}
                  </h3>
                  <p className="text-slate-500 mt-1">
                    Driver:{" "}
                    {route.truck_id === 2 ? "Michael Chen" : "Sarah Johnson"}
                  </p>
                  <p className="text-slate-500">Load: {route.load}</p>
                  <p className="text-slate-500">
                    Stops: {route.stops.length - 2}
                  </p>
                  <button
                    onClick={() => {
                      setSelectedTruckId(route.truck_id);
                      setCurrentView("dashboard");
                    }}
                    className="mt-4 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                  >
                    View Details
                  </button>
                </div>
              ))}
            </div>
          </div>
        );

      case "routes":
        return (
          <div className="p-8">
            <h2 className="text-2xl font-semibold text-slate-900 mb-6">
              Route Optimization
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Control Panel */}
              <div className="lg:col-span-1 space-y-6">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                  <h3 className="text-lg font-medium text-slate-900 mb-4">
                    Optimization Settings
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Select Truck
                      </label>
                      <select
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={selectedTruckId || ""}
                        onChange={(e) =>
                          setSelectedTruckId(Number(e.target.value))
                        }
                      >
                        {data.routes.map((route) => (
                          <option key={route.truck_id} value={route.truck_id}>
                            Truck #{route.truck_id} (Driver:{" "}
                            {route.truck_id === 2
                              ? "Michael Chen"
                              : "Sarah Johnson"}
                            )
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Optimization Priority
                      </label>
                      <select
                        id="optimization-priority"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        defaultValue="distance"
                      >
                        <option value="distance">Minimize Distance</option>
                        <option value="time">Minimize Time</option>
                        <option value="balanced">Balanced</option>
                      </select>
                    </div>

                    <button
                      onClick={async () => {
                        if (!selectedRoute) {
                          alert("Please select a truck first");
                          return;
                        }

                        const accessToken = import.meta.env
                          .VITE_MAPBOX_ACCESS_TOKEN;
                        if (!accessToken) {
                          alert("Mapbox access token is missing");
                          return;
                        }

                        setIsOptimizing(true);

                        try {
                          const optimizationService =
                            new RouteOptimizationService(accessToken);

                          // Get all stops including depots
                          const stops = selectedRoute.stops;

                          const result =
                            await optimizationService.optimizeRoute(stops);

                          if (result.success) {
                            setOptimizedRoute(result.route);

                            // Show success message
                            const comparison =
                              optimizationService.compareRoutes(
                                selectedRoute,
                                result.route,
                              );
                            alert(
                              `Optimization complete!\n\n` +
                                `Original distance: ${comparison.originalDistance} km\n` +
                                `Optimized distance: ${comparison.optimizedDistance} km\n` +
                                `Savings: ${comparison.distanceSaved} km (${comparison.percentImprovement}% improvement)`,
                            );
                          } else {
                            alert(`Optimization failed: ${result.error}`);
                          }
                        } catch (error) {
                          console.error("Optimization error:", error);
                          alert("Failed to optimize route. Please try again.");
                        } finally {
                          setIsOptimizing(false);
                        }
                      }}
                      disabled={isOptimizing}
                      className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isOptimizing ? (
                        <span className="flex items-center justify-center gap-2">
                          <ArrowPathIcon className="w-4 h-4 animate-spin" />
                          Optimizing...
                        </span>
                      ) : (
                        "Optimize Route"
                      )}
                    </button>
                  </div>
                </div>

                {/* Current Route Info */}
                {selectedRoute && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                    <h3 className="text-lg font-medium text-slate-900 mb-4">
                      Current Route
                    </h3>

                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500">Total Distance</span>
                        <span className="text-slate-900 font-medium">
                          {(selectedRoute.distance_m / 1000).toFixed(1)} km
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500">Number of Stops</span>
                        <span className="text-slate-900 font-medium">
                          {selectedRoute.stops.length - 2}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-500">Total Load</span>
                        <span className="text-slate-900 font-medium">
                          {selectedRoute.load}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Optimization Results */}
                {optimizedRoute && (
                  <OptimizationResults
                    isOptimizing={isOptimizing}
                    originalRoute={selectedRoute}
                    optimizedRoute={optimizedRoute}
                    onApplyOptimization={(optimizedRoute) => {
                      alert(
                        "Optimized route applied! The map would now show the new route.",
                      );
                      setLiveLeg((prev) => ({
                        ...prev,
                        geometry: optimizedRoute.geometry,
                        instructions: optimizedRoute.instructions,
                        distance: optimizedRoute.distance,
                        duration: optimizedRoute.duration,
                      }));
                    }}
                  />
                )}
              </div>

              {/* Map Panel */}
              <div className="lg:col-span-2">
                <MapPanel
                  selectedRoute={selectedRoute}
                  location={location}
                  liveLeg={optimizedRoute || displayedLiveRoute}
                  nextStop={nextStop}
                  reorderedRemainingStops={remainingStops}
                />
              </div>
            </div>
          </div>
        );

      case "analytics":
        return (
          <div className="p-8">
            <h2 className="text-2xl font-semibold text-slate-900 mb-6">
              Analytics Dashboard
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                <h3 className="text-lg font-medium text-slate-900">
                  Performance Metrics
                </h3>
                <div className="mt-4 space-y-3">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Distance</span>
                    <span className="text-slate-900 font-medium">
                      {(data.summary.total_distance_m / 1000).toFixed(1)} km
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Active Trucks</span>
                    <span className="text-slate-900 font-medium">
                      {data.summary.active_trucks}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Efficiency</span>
                    <span className="text-slate-900 font-medium">
                      {data.summary.percent_improvement}%
                    </span>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                <h3 className="text-lg font-medium text-slate-900">Savings</h3>
                <div className="mt-4 space-y-3">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Distance Saved</span>
                    <span className="text-green-600 font-medium">
                      {(data.summary.distance_saved_m / 1000).toFixed(1)} km
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Optimization</span>
                    <span className="text-green-600 font-medium">
                      {data.summary.percent_improvement}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case "dashboard":
      default:
        return (
          <>
            {/* Page header */}
            <div className="mb-8">
              <h1 className="text-2xl font-semibold text-slate-900">
                Dashboard Overview
              </h1>
              <p className="text-slate-500 mt-1">
                Monitor and manage your fleet in real-time
              </p>
            </div>

            {/* Quick stats */}
            <div className="mb-8">
              <QuickStats summary={data.summary} />
            </div>

            {/* Main grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left column - Fleet and routes */}
              <div className="lg:col-span-1 space-y-6">
                {userRole === "admin" && (
                  <FleetStatus
                    routes={data.routes}
                    selectedTruckId={selectedTruckId}
                    onSelectTruck={setSelectedTruckId}
                  />
                )}
                <RouteOptimization
                  route={selectedRoute}
                  nextStop={nextStop}
                  remainingStops={remainingStops}
                />
              </div>

              {/* Middle column - Map */}
              <div className="lg:col-span-1">
                <MapPanel
                  selectedRoute={selectedRoute}
                  location={location}
                  liveLeg={displayedLiveRoute}
                  nextStop={nextStop}
                  reorderedRemainingStops={remainingStops}
                />
              </div>

              {/* Right column - Navigation */}
              <div className="lg:col-span-1 space-y-6">
                <DriverNavigationPanel
                  liveLeg={displayedLiveRoute}
                  nextStop={nextStop}
                  location={location}
                  onArriveAtStop={handleArriveAtStop}
                  remainingStops={remainingStops}
                />

                {/* Driver instructions card (optional - can remove if DriverNavigationPanel already shows instructions) */}
                {liveLeg && liveLeg.instructions && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                    <h3 className="text-sm font-medium text-slate-900 mb-4">
                      Next Maneuvers
                    </h3>
                    <div className="space-y-3">
                      {liveLeg.instructions
                        .slice(0, 3)
                        .map((instruction, idx) => (
                          <div key={idx} className="flex items-start gap-3">
                            <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-xs text-slate-600">
                              {idx + 1}
                            </div>
                            <p className="text-sm text-slate-700">
                              {instruction}
                            </p>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
              {/* Simulation Controls - only show when there's a live route */}
              {displayedLiveRoute && (
                <SimulationControls
                  isRunning={simulationRunning}
                  onStart={startSimulation}
                  onPause={pauseSimulation}
                  onStop={stopSimulation}
                  onSpeedChange={changeSimSpeed}
                  progress={simulationProgress}
                  visitedStops={visitedStops}
                  totalStops={remainingStops.length}
                  currentStop={currentSimStop}
                />
              )}
            </div>
          </>
        );
    }
  };
  {
    /* Deviation Alert */
  }
  <DeviationAlert
    isVisible={deviationAlert.visible}
    message={deviationAlert.message}
    attemptsLeft={deviationAlert.attemptsLeft}
    severity={deviationAlert.severity}
    onDismiss={() => setDeviationAlert((prev) => ({ ...prev, visible: false }))}
    onReroute={() => {
      // Force reroute back to planned path
      setDeviationAlert((prev) => ({ ...prev, visible: false }));
      // The simulation will automatically reroute
    }}
  />;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        userRole={userRole}
        onRoleToggle={toggleRole}
        onNavigate={handleNavigate}
      />

      <main className="px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-[1600px] mx-auto">{renderContent()}</div>
      </main>

      {/* Driver View Modal */}
      {showDriverView && (
        <DriverView
          isOpen={showDriverView}
          onClose={handleCloseDriverView}
          selectedRoute={selectedRoute}
          location={location}
          liveLeg={displayedLiveRoute}
          nextStop={nextStop}
          remainingStops={remainingStops}
          onArriveAtStop={handleArriveAtStop}
        />
      )}
    </div>
  );
}
