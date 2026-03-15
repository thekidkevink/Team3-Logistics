import { useEffect, useRef, useState } from "react";

export default function useLiveLocation() {
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState("");
  const [permissionState, setPermissionState] = useState("unknown");
  const [isSimulated, setIsSimulated] = useState(false);

  const watchIdRef = useRef(null);
  const isSimulatedRef = useRef(false);

  useEffect(() => {
    isSimulatedRef.current = isSimulated;
  }, [isSimulated]);

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setLocationError("Geolocation is not supported on this browser.");
      return;
    }

    let permissionStatus;

    const handleSimulationUpdate = (event) => {
      const detail = event.detail;
      if (!detail) return;

      setLocation({
        latitude: detail.latitude,
        longitude: detail.longitude,
        accuracy: detail.accuracy ?? 5,
        heading: detail.heading ?? null,
        speed: detail.speed ?? null,
        timestamp: detail.timestamp ?? Date.now(),
        isSimulated: true,
        deviation: Boolean(detail.deviation),
      });

      setIsSimulated(true);
      setLocationError("");
    };

    const handleSimulationModeChange = (event) => {
      const nextIsSimulated = Boolean(event.detail?.isSimulated);
      setIsSimulated(nextIsSimulated);

      if (nextIsSimulated) {
        setLocationError("");
      }
    };

    window.addEventListener(
      "simulation-location-update",
      handleSimulationUpdate,
    );
    window.addEventListener(
      "simulation-mode-change",
      handleSimulationModeChange,
    );

    async function initLocation() {
      try {
        if ("permissions" in navigator && navigator.permissions?.query) {
          permissionStatus = await navigator.permissions.query({
            name: "geolocation",
          });

          setPermissionState(permissionStatus.state);
          permissionStatus.onchange = () =>
            setPermissionState(permissionStatus.state);
        }
      } catch {
        // ignore permission query issues
      }

      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          if (isSimulatedRef.current) return;

          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            heading: position.coords.heading,
            speed: position.coords.speed,
            timestamp: position.timestamp,
            isSimulated: false,
            deviation: false,
          });

          setLocationError("");
        },
        (error) => {
          if (isSimulatedRef.current) return;
          setLocationError(error.message || "Unable to read live location.");
        },
        {
          enableHighAccuracy: true,
          maximumAge: 5000,
          timeout: 15000,
        },
      );
    }

    initLocation();

    return () => {
      if (watchIdRef.current != null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }

      if (permissionStatus) {
        permissionStatus.onchange = null;
      }

      window.removeEventListener(
        "simulation-location-update",
        handleSimulationUpdate,
      );
      window.removeEventListener(
        "simulation-mode-change",
        handleSimulationModeChange,
      );
    };
  }, []);

  const setSimulatedLocation = (simLocation) => {
    setLocation({
      ...simLocation,
      isSimulated: true,
    });
    setIsSimulated(true);
    setLocationError("");
  };

  const useRealGPS = () => {
    setIsSimulated(false);
  };

  return {
    location,
    locationError,
    permissionState,
    isSimulated,
    setSimulatedLocation,
    useRealGPS,
  };
}
