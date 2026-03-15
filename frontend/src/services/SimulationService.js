class SimulationService {
  constructor() {
    this.intervalId = null;
    this.route = null;
    this.callback = null;

    this.speed = 50; // km/h
    this.isRunning = false;

    this.routeStops = [];
    this.visitedStops = new Set();

    this.segmentDistances = [];
    this.cumulativeDistances = [];
    this.totalDistanceKm = 0;
    this.currentDistanceKm = 0;
    this.currentIndex = 0;

    this.startedAt = null;
    this.pausedAt = null;
    this.pausedDurationMs = 0;

    this.deviationMode = false;
    this.deviationCount = 0;
    this.maxDeviationAttempts = 3;
    this.deviationPath = null;
  }

  startSimulation(route, onPositionUpdate, speed = 50) {
    if (!route?.geometry?.coordinates?.length) {
      console.error("No route coordinates available");
      return null;
    }

    this.stopSimulation(false);

    this.route = route;
    this.callback = onPositionUpdate;
    this.speed = speed;
    this.isRunning = true;

    this.currentDistanceKm = 0;
    this.currentIndex = 0;
    this.visitedStops.clear();

    this.deviationMode = false;
    this.deviationCount = 0;
    this.deviationPath = null;

    this.buildDistanceTables(route.geometry.coordinates);

    this.startedAt = Date.now();
    this.pausedAt = null;
    this.pausedDurationMs = 0;

    this.emit({
      type: "started",
      progress: 0,
      message: "Simulation started.",
    });

    this.intervalId = setInterval(() => this.tick(), 100);
    return this;
  }

  buildDistanceTables(coordinates) {
    this.segmentDistances = [];
    this.cumulativeDistances = [0];

    let running = 0;

    for (let i = 0; i < coordinates.length - 1; i++) {
      const distance = this.calculateDistance(
        coordinates[i],
        coordinates[i + 1],
      );
      this.segmentDistances.push(distance);
      running += distance;
      this.cumulativeDistances.push(running);
    }

    this.totalDistanceKm = running;
  }

  tick() {
    if (!this.isRunning || !this.route?.geometry?.coordinates?.length) return;

    if (this.deviationMode) {
      this.tickDeviation();
      return;
    }

    const elapsedMs = Date.now() - this.startedAt - this.pausedDurationMs;
    const distanceTravelledKm = Math.min(
      this.totalDistanceKm,
      (this.speed * elapsedMs) / 3600000,
    );

    this.currentDistanceKm = distanceTravelledKm;

    const position = this.getPositionAtDistance(distanceTravelledKm);
    if (!position) return;

    this.currentIndex = position.segmentIndex;

    const nearbyStop = this.checkNearbyStops(position.coord);

    this.emit({
      type: "progress",
      latitude: position.coord[1],
      longitude: position.coord[0],
      accuracy: 5,
      speed: this.speed,
      heading: position.heading,
      timestamp: Date.now(),
      progress: this.totalDistanceKm
        ? (distanceTravelledKm / this.totalDistanceKm) * 100
        : 0,
      remainingDistanceKm: Math.max(
        0,
        this.totalDistanceKm - distanceTravelledKm,
      ),
      deviation: false,
    });

    if (nearbyStop) {
      this.emit({
        type: "arrived-stop",
        currentStop: nearbyStop,
        progress: this.totalDistanceKm
          ? (distanceTravelledKm / this.totalDistanceKm) * 100
          : 0,
        message: `Arrived at ${nearbyStop.location_name}.`,
      });
    }

    if (distanceTravelledKm >= this.totalDistanceKm) {
      this.finishSimulation();
    }
  }

  getPositionAtDistance(distanceKm) {
    const coordinates = this.route.geometry.coordinates;
    if (!coordinates.length) return null;
    if (coordinates.length === 1) {
      return {
        coord: coordinates[0],
        segmentIndex: 0,
        heading: 0,
      };
    }

    if (distanceKm <= 0) {
      return {
        coord: coordinates[0],
        segmentIndex: 0,
        heading: this.calculateBearing(coordinates[0], coordinates[1]),
      };
    }

    if (distanceKm >= this.totalDistanceKm) {
      const last = coordinates.length - 1;
      return {
        coord: coordinates[last],
        segmentIndex: last - 1,
        heading: this.calculateBearing(
          coordinates[last - 1],
          coordinates[last],
        ),
      };
    }

    for (let i = 0; i < this.segmentDistances.length; i++) {
      const startDistance = this.cumulativeDistances[i];
      const endDistance = this.cumulativeDistances[i + 1];

      if (distanceKm >= startDistance && distanceKm <= endDistance) {
        const segmentDistance = endDistance - startDistance;
        const ratio =
          segmentDistance === 0
            ? 0
            : (distanceKm - startDistance) / segmentDistance;

        const start = coordinates[i];
        const end = coordinates[i + 1];

        return {
          coord: this.interpolatePosition(start, end, ratio),
          segmentIndex: i,
          heading: this.calculateBearing(start, end),
        };
      }
    }

    return null;
  }

  takeWrongTurn() {
    if (!this.isRunning || this.deviationMode || !this.route) return;

    const currentPosition = this.getPositionAtDistance(this.currentDistanceKm);
    if (!currentPosition) return;

    this.deviationMode = true;
    this.deviationCount += 1;

    const wrongHeading = (currentPosition.heading + 90) % 360;
    const deviationDistanceMeters = 180;

    const endCoord = this.calculateDeviationPoint(
      currentPosition.coord,
      wrongHeading,
      deviationDistanceMeters,
    );

    this.deviationPath = {
      start: currentPosition.coord,
      end: endCoord,
      startTime: Date.now(),
      durationMs: 3500,
      heading: wrongHeading,
    };

    this.emit({
      type: "deviation-started",
      message:
        "Driver has taken a wrong turn and is moving off the planned route.",
      attemptsLeft: Math.max(
        0,
        this.maxDeviationAttempts - this.deviationCount,
      ),
      severity:
        this.deviationCount >= this.maxDeviationAttempts ? "error" : "warning",
    });
  }

  tickDeviation() {
    if (!this.deviationPath) return;

    const elapsed = Date.now() - this.deviationPath.startTime;
    const progress = Math.min(1, elapsed / this.deviationPath.durationMs);
    const coord = this.interpolatePosition(
      this.deviationPath.start,
      this.deviationPath.end,
      progress,
    );

    this.emit({
      type: "deviation-progress",
      latitude: coord[1],
      longitude: coord[0],
      accuracy: 8,
      speed: Math.max(20, this.speed * 0.5),
      heading: this.deviationPath.heading,
      timestamp: Date.now(),
      deviation: true,
      progress: this.totalDistanceKm
        ? (this.currentDistanceKm / this.totalDistanceKm) * 100
        : 0,
    });

    if (progress >= 1) {
      const nearest = this.findNearestRoutePoint(coord);

      if (nearest) {
        this.currentIndex = nearest.index;
        this.currentDistanceKm = this.cumulativeDistances[nearest.index] ?? 0;
      }

      this.deviationMode = false;
      this.deviationPath = null;

      this.emit({
        type: "rerouted",
        message: "Driver has been returned to the planned route.",
        attemptsLeft: Math.max(
          0,
          this.maxDeviationAttempts - this.deviationCount,
        ),
      });
    }
  }

  finishSimulation() {
    this.clearTimer();
    this.isRunning = false;

    this.emit({
      type: "completed",
      progress: 100,
      message: "Simulation complete. Route finished.",
    });
  }

  stopSimulation(emitStopped = true) {
    this.clearTimer();
    this.isRunning = false;
    this.deviationMode = false;
    this.deviationPath = null;

    if (emitStopped) {
      this.emit({
        type: "stopped",
        progress: 0,
        message: "Simulation stopped.",
      });
    }
  }

  pauseSimulation() {
    if (!this.isRunning) return;
    this.isRunning = false;
    this.pausedAt = Date.now();

    this.emit({
      type: "paused",
      progress: this.totalDistanceKm
        ? (this.currentDistanceKm / this.totalDistanceKm) * 100
        : 0,
      message: "Simulation paused.",
    });
  }

  resumeSimulation() {
    if (this.isRunning || !this.pausedAt) return;

    this.pausedDurationMs += Date.now() - this.pausedAt;
    this.pausedAt = null;
    this.isRunning = true;

    this.emit({
      type: "resumed",
      progress: this.totalDistanceKm
        ? (this.currentDistanceKm / this.totalDistanceKm) * 100
        : 0,
      message: "Simulation resumed.",
    });
  }

  setSpeed(speed) {
    this.speed = speed;
    this.emit({
      type: "speed-changed",
      speed,
      progress: this.totalDistanceKm
        ? (this.currentDistanceKm / this.totalDistanceKm) * 100
        : 0,
      message: `Simulation speed changed to ${speed} km/h.`,
    });
  }

  emit(payload) {
    if (typeof this.callback === "function") {
      this.callback(payload);
    }
  }

  clearTimer() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  calculateDeviationPoint(startCoord, heading, distanceMeters) {
    const R = 6371000;
    const lat1 = (startCoord[1] * Math.PI) / 180;
    const lon1 = (startCoord[0] * Math.PI) / 180;
    const bearing = (heading * Math.PI) / 180;

    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(distanceMeters / R) +
        Math.cos(lat1) * Math.sin(distanceMeters / R) * Math.cos(bearing),
    );

    const lon2 =
      lon1 +
      Math.atan2(
        Math.sin(bearing) * Math.sin(distanceMeters / R) * Math.cos(lat1),
        Math.cos(distanceMeters / R) - Math.sin(lat1) * Math.sin(lat2),
      );

    return [(lon2 * 180) / Math.PI, (lat2 * 180) / Math.PI];
  }

  findNearestRoutePoint(coord) {
    if (!this.route?.geometry?.coordinates?.length) return null;

    let minDist = Infinity;
    let nearestIndex = 0;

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
      distanceKm: minDist,
    };
  }

  interpolatePosition(start, end, progress) {
    return [
      start[0] + (end[0] - start[0]) * progress,
      start[1] + (end[1] - start[1]) * progress,
    ];
  }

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
    if (!this.routeStops?.length) return null;

    const thresholdKm = 0.08; // 80m

    for (const stop of this.routeStops) {
      const stopCoord = [stop.longitude, stop.latitude];
      const distance = this.calculateDistance(currentCoord, stopCoord);

      if (
        distance < thresholdKm &&
        !this.visitedStops.has(stop.location_name)
      ) {
        this.visitedStops.add(stop.location_name);
        return stop;
      }
    }

    return null;
  }

  setRouteStops(stops) {
    this.routeStops = Array.isArray(stops) ? stops : [];
    this.visitedStops.clear();
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      progress: this.totalDistanceKm
        ? (this.currentDistanceKm / this.totalDistanceKm) * 100
        : 0,
      visitedStops: Array.from(this.visitedStops),
      remainingStops:
        this.routeStops?.filter(
          (stop) => !this.visitedStops.has(stop.location_name),
        ) || [],
      deviationMode: this.deviationMode,
      deviationCount: this.deviationCount,
      speed: this.speed,
    };
  }
}

export default new SimulationService();
