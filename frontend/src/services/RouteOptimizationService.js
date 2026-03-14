// Mapbox Optimization API service
class RouteOptimizationService {
  constructor(accessToken) {
    this.accessToken = accessToken;
    this.baseUrl = "https://api.mapbox.com/optimized-trips/v1/mapbox/driving";
  }

  // Optimize a route with multiple stops
  async optimizeRoute(stops, options = {}) {
    if (!this.accessToken) {
      throw new Error("Mapbox access token is required");
    }

    if (stops.length < 2) {
      throw new Error("At least 2 stops are required for optimization");
    }

    // Format coordinates for Mapbox API (longitude,latitude)
    const coordinates = stops
      .map((stop) => `${stop.longitude},${stop.latitude}`)
      .join(";");

    // Build query parameters
    const params = new URLSearchParams({
      access_token: this.accessToken,
      geometries: "geojson",
      overview: "full",
      steps: true,
      annotations: "distance,duration",
      source: "first", // Start from first stop
      destination: "last", // End at last stop
      roundtrip: "false", // Don't return to start
    });

    // Add optional parameters
    if (options.approach) {
      params.append("approaches", stops.map(() => options.approach).join(";"));
    }

    if (options.bearings) {
      params.append("bearings", options.bearings.join(";"));
    }

    const url = `${this.baseUrl}/${coordinates}?${params.toString()}`;

    try {
      console.log("Calling Mapbox Optimization API:", url);

      const response = await fetch(url);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Optimization failed");
      }

      const data = await response.json();

      // Process the response
      const optimizedRoute = data.trips?.[0];

      if (!optimizedRoute) {
        throw new Error("No optimized route returned");
      }

      // Create a GeoJSON feature for the optimized route
      const routeGeometry = {
        type: "Feature",
        properties: {},
        geometry: optimizedRoute.geometry,
      };

      return {
        success: true,
        route: {
          distance: optimizedRoute.distance,
          duration: optimizedRoute.duration,
          geometry: routeGeometry,
          legs: optimizedRoute.legs,
          waypoints: data.waypoints,
          // Reorder stops based on optimization
          optimizedStopOrder: data.waypoints.map((wp) => wp.waypoint_index),
          // Extract turn-by-turn instructions
          instructions:
            optimizedRoute.legs?.flatMap(
              (leg) =>
                leg.steps?.map((step) => step.maneuver.instruction) || [],
            ) || [],
        },
      };
    } catch (error) {
      console.error("Route optimization error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Calculate distance matrix between stops
  async getDistanceMatrix(stops) {
    if (!this.accessToken) {
      throw new Error("Mapbox access token is required");
    }

    const coordinates = stops
      .map((stop) => `${stop.longitude},${stop.latitude}`)
      .join(";");

    const url = `https://api.mapbox.com/directions-matrix/v1/mapbox/driving/${coordinates}?access_token=${this.accessToken}&annotations=distance,duration`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Failed to get distance matrix");
      }

      const data = await response.json();

      return {
        success: true,
        distances: data.distances,
        durations: data.durations,
        destinations: data.destinations,
        sources: data.sources,
      };
    } catch (error) {
      console.error("Distance matrix error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Compare original vs optimized route
  compareRoutes(originalRoute, optimizedRoute) {
    const originalDistance = originalRoute.distance_m || originalRoute.distance;
    const optimizedDistance = optimizedRoute.distance;

    const distanceSaved = originalDistance - optimizedDistance;
    const percentImprovement = (distanceSaved / originalDistance) * 100;

    return {
      originalDistance: (originalDistance / 1000).toFixed(1),
      optimizedDistance: (optimizedDistance / 1000).toFixed(1),
      distanceSaved: (distanceSaved / 1000).toFixed(1),
      percentImprovement: percentImprovement.toFixed(1),
      timeSaved: (
        (originalRoute.duration_s - optimizedRoute.duration) /
        60
      ).toFixed(0),
      isImproved: distanceSaved > 0,
    };
  }
}

export default RouteOptimizationService;
