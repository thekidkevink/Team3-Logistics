class SimulationService {
  constructor() {
    this.intervalId = null;
    this.currentIndex = 0;
    this.route = null;
    this.speed = 50; // km/h
    this.callback = null;
    this.isRunning = false;
    this.visitedStops = new Set();

    // New properties for deviation detection
    this.deviationThreshold = 100; // meters - how far off route before triggering
    this.deviationCount = 0;
    this.maxDeviationAttempts = 3; // Number of deviations before forced correction
    this.deviationMode = false;
    this.originalRoute = null;
    this.deviationStartTime = null;
  }

  // Start simulation along a route
  startSimulation(route, onPositionUpdate, speed = 50) {
    if (!route || !route.geometry || !route.geometry.coordinates) {
      console.error("No route coordinates available");
      return;
    }

    this.stopSimulation();

    this.route = route;
    this.originalRoute = JSON.parse(JSON.stringify(route)); // Store original for comparison
    this.speed = speed;
    this.callback = onPositionUpdate;
    this.currentIndex = 0;
    this.isRunning = true;
    this.visitedStops.clear();

    // Reset deviation tracking
    this.deviationCount = 0;
    this.deviationMode = false;
    this.deviationStartTime = null;

    const coordinates = route.geometry.coordinates;
    const totalDistance = this.calculateRouteDistance(coordinates);
    const totalTimeMs = (totalDistance / this.speed) * 3600000;
    const stepInterval = totalTimeMs / coordinates.length;

    console.log(
      `Simulation started: ${coordinates.length} points, ${totalDistance.toFixed(2)}km, ${(totalTimeMs / 60000).toFixed(0)}min`,
    );

    this.intervalId = setInterval(() => {
      if (!this.isRunning) return;

      // Handle deviation mode
      if (this.deviationMode) {
        this.handleDeviationMovement();
        return;
      }

      // Normal route following
      if (this.currentIndex >= coordinates.length - 1) {
        this.stopSimulation();
        if (this.callback) {
          this.callback({ finished: true });
        }
        return;
      }

      this.currentIndex++;
      const coord = coordinates[this.currentIndex];

      if (coord && this.callback) {
        const prevCoord = coordinates[this.currentIndex - 1];
        const speed = this.calculateSpeed(prevCoord, coord);
        const heading = this.calculateBearing(prevCoord, coord);

        // Check for deviation (intentional wrong turn)
        this.checkForDeviation(coord, heading);

        const nearbyStop = this.checkNearbyStops(coord);

        this.callback({
          latitude: coord[1],
          longitude: coord[0],
          accuracy: 5,
          speed: speed * 3.6,
          heading: heading,
          timestamp: Date.now(),
          currentStop: nearbyStop,
          progress: (this.currentIndex / coordinates.length) * 100,
          remainingPoints: coordinates.length - this.currentIndex,
          deviation: this.deviationMode,
          deviationCount: this.deviationCount,
        });
      }
    }, 100);

    return this;
  }

  // New method: Check if driver is deviating from route
  checkForDeviation(currentCoord, currentHeading) {
    // Simulate random deviations (for testing)
    // In real life, this would be triggered by user input or random chance
    if (Math.random() < 0.01 && !this.deviationMode) {
      // 1% chance of deviation
      this.triggerDeviation(currentCoord, currentHeading);
    }
  }

  // New method: Trigger a deliberate deviation
  triggerDeviation(currentCoord, currentHeading) {
    if (this.deviationMode) return; // Already in deviation mode

    this.deviationMode = true;
    this.deviationStartTime = Date.now();
    this.deviationCount++;

    console.log(
      `⚠️ Route deviation detected! Attempt ${this.deviationCount}/${this.maxDeviationAttempts}`,
    );

    // Calculate a wrong turn (90 degrees off course)
    const wrongHeading = (currentHeading + 90) % 360;
    const deviationDistance = 200; // meters to go off route

    // Calculate deviation point
    const deviationPoint = this.calculateDeviationPoint(
      currentCoord,
      wrongHeading,
      deviationDistance,
    );

    this.deviationPath = {
      start: currentCoord,
      end: deviationPoint,
      startTime: Date.now(),
      duration: 5000, // 5 seconds off route
      heading: wrongHeading,
    };

    // Notify about deviation
    if (this.callback) {
      this.callback({
        deviationAlert: true,
        message: `You are off route! Return to the planned route.`,
        attemptsLeft: this.maxDeviationAttempts - this.deviationCount,
      });
    }
  }

  // New method: Handle movement during deviation
  handleDeviationMovement() {
    if (!this.deviationPath) return;

    const now = Date.now();
    const elapsed = now - this.deviationPath.startTime;

    if (elapsed >= this.deviationPath.duration) {
      // Time to return to route
      this.deviationMode = false;

      // Teleport back to nearest route point
      const nearestPoint = this.findNearestRoutePoint(this.deviationPath.start);
      if (nearestPoint) {
        this.currentIndex = nearestPoint.index;

        if (this.callback) {
          this.callback({
            reroutingAlert: true,
            message: `Rerouting back to planned route.`,
            attemptsLeft: this.maxDeviationAttempts - this.deviationCount,
          });
        }
      }
      return;
    }

    // Continue moving in wrong direction
    const progress = elapsed / this.deviationPath.duration;
    const currentPos = this.interpolatePosition(
      this.deviationPath.start,
      this.deviationPath.end,
      progress,
    );

    if (this.callback) {
      this.callback({
        latitude: currentPos[1],
        longitude: currentPos[0],
        accuracy: 10,
        speed: 30,
        heading: this.deviationPath.heading,
        timestamp: Date.now(),
        deviation: true,
        deviationAlert:
          this.deviationCount === 1 ? "First warning" : "Final warning",
        attemptsLeft: this.maxDeviationAttempts - this.deviationCount,
      });
    }
  }

  // New method: Calculate point in wrong direction
  calculateDeviationPoint(startCoord, heading, distance) {
    const R = 6371000; // Earth's radius in meters
    const lat1 = (startCoord[1] * Math.PI) / 180;
    const lon1 = (startCoord[0] * Math.PI) / 180;
    const bearing = (heading * Math.PI) / 180;

    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(distance / R) +
        Math.cos(lat1) * Math.sin(distance / R) * Math.cos(bearing),
    );

    const lon2 =
      lon1 +
      Math.atan2(
        Math.sin(bearing) * Math.sin(distance / R) * Math.cos(lat1),
        Math.cos(distance / R) - Math.sin(lat1) * Math.sin(lat2),
      );

    return [(lon2 * 180) / Math.PI, (lat2 * 180) / Math.PI];
  }

  // New method: Find nearest point on route
  findNearestRoutePoint(coord) {
    if (!this.route || !this.route.geometry.coordinates) return null;

    let minDist = Infinity;
    let nearestIndex = -1;

    this.route.geometry.coordinates.forEach((routeCoord, index) => {
      const dist = this.calculateDistance(coord, routeCoord);
      if (dist < minDist) {
        minDist = dist;
        nearestIndex = index;
      }
    });

    return {
      index: nearestIndex,
      coord: this.route.geometry.coordinates[nearestIndex],
      distance: minDist,
    };
  }

  // New method: Interpolate between two positions
  interpolatePosition(start, end, progress) {
    return [
      start[0] + (end[0] - start[0]) * progress,
      start[1] + (end[1] - start[1]) * progress,
    ];
  }

  // New method: Manually trigger a wrong turn (for testing)
  takeWrongTurn() {
    if (!this.isRunning || this.deviationMode) return;

    const currentCoord = this.route.geometry.coordinates[this.currentIndex];
    const currentHeading = this.calculateBearing(
      this.route.geometry.coordinates[Math.max(0, this.currentIndex - 1)],
      currentCoord,
    );

    this.triggerDeviation(currentCoord, currentHeading);
  }

  // Rest of your existing methods...
  calculateDistance(coord1, coord2) {
    const R = 6371;
    const lat1 = (coord1[1] * Math.PI) / 180;
    const lat2 = (coord2[1] * Math.PI) / 180;
    const lon1 = (coord1[0] * Math.PI) / 180;
    const lon2 = (coord2[0] * Math.PI) / 180;

    const dlat = lat2 - lat1;
    const dlon = lon2 - lon1;

    const a =
      Math.sin(dlat / 2) * Math.sin(dlat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dlon / 2) * Math.sin(dlon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  calculateRouteDistance(coordinates) {
    let total = 0;
    for (let i = 0; i < coordinates.length - 1; i++) {
      total += this.calculateDistance(coordinates[i], coordinates[i + 1]);
    }
    return total;
  }

  calculateSpeed(coord1, coord2) {
    const distance = this.calculateDistance(coord1, coord2);
    return distance * 36000;
  }

  calculateBearing(coord1, coord2) {
    const lat1 = (coord1[1] * Math.PI) / 180;
    const lat2 = (coord2[1] * Math.PI) / 180;
    const lon1 = (coord1[0] * Math.PI) / 180;
    const lon2 = (coord2[0] * Math.PI) / 180;

    const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);

    let bearing = (Math.atan2(y, x) * 180) / Math.PI;
    bearing = (bearing + 360) % 360;

    return bearing;
  }

  checkNearbyStops(currentCoord) {
    if (!this.routeStops) return null;

    const threshold = 0.1;

    for (const stop of this.routeStops) {
      const stopCoord = [stop.longitude, stop.latitude];
      const distance = this.calculateDistance(currentCoord, stopCoord);

      if (distance < threshold && !this.visitedStops.has(stop.location_name)) {
        this.visitedStops.add(stop.location_name);
        return stop;
      }
    }

    return null;
  }

  setRouteStops(stops) {
    this.routeStops = stops;
    this.visitedStops.clear();
  }

  stopSimulation() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    this.deviationMode = false;
  }

  pauseSimulation() {
    this.isRunning = false;
  }

  resumeSimulation() {
    this.isRunning = true;
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      progress:
        (this.currentIndex / (this.route?.geometry?.coordinates?.length || 1)) *
        100,
      visitedStops: Array.from(this.visitedStops),
      remainingStops:
        this.routeStops?.filter(
          (s) => !this.visitedStops.has(s.location_name),
        ) || [],
      deviationMode: this.deviationMode,
      deviationCount: this.deviationCount,
    };
  }
}

export default new SimulationService();
