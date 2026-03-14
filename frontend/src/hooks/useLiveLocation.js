import { useEffect, useState } from "react";

export default function useLiveLocation() {
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState("");
  const [permissionState, setPermissionState] = useState("unknown");
  const [isSimulated, setIsSimulated] = useState(false);

  useEffect(() => {
    let watchId;

    // Listen for simulation updates
    const handleSimulationUpdate = (event) => {
      setLocation(event.detail);
      setIsSimulated(true);
    };

    window.addEventListener(
      "simulation-location-update",
      handleSimulationUpdate,
    );

    async function initLocation() {
      if (!("geolocation" in navigator)) {
        setLocationError("Geolocation is not supported on this browser.");
        return;
      }

      try {
        if ("permissions" in navigator && navigator.permissions?.query) {
          const result = await navigator.permissions.query({
            name: "geolocation",
          });
          setPermissionState(result.state);
          result.onchange = () => setPermissionState(result.state);
        }
      } catch {
        // ignore permission query issues
      }

      // Only use real GPS if not in simulation mode
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          if (!isSimulated) {
            // Only update from GPS if not simulating
            setLocation({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              heading: position.coords.heading,
              speed: position.coords.speed,
              timestamp: position.timestamp,
              isSimulated: false,
            });
            setLocationError("");
          }
        },
        (error) => {
          if (!isSimulated) {
            setLocationError(error.message || "Unable to read live location.");
          }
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
      if (watchId != null) navigator.geolocation.clearWatch(watchId);
      window.removeEventListener(
        "simulation-location-update",
        handleSimulationUpdate,
      );
    };
  }, [isSimulated]);

  // Function to manually set location (for simulation)
  const setSimulatedLocation = (simLocation) => {
    setLocation({
      ...simLocation,
      isSimulated: true,
    });
    setIsSimulated(true);
  };

  // Function to switch back to real GPS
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
