import { useEffect, useState } from "react";

export default function useLiveLocation() {
  const [location, setLocation] = useState(null);
  const [locationError, setLocationError] = useState("");
  const [permissionState, setPermissionState] = useState("unknown");

  useEffect(() => {
    let watchId;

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

      watchId = navigator.geolocation.watchPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            heading: position.coords.heading,
            speed: position.coords.speed,
            timestamp: position.timestamp,
          });
          setLocationError("");
        },
        (error) => {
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
      if (watchId != null) navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  return { location, locationError, permissionState };
}
