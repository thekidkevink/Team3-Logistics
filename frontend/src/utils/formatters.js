export function metersToKm(value) {
  if (value == null) return "0.00";
  return (value / 1000).toFixed(2);
}

export function makeDisplayName(locationName) {
  if (!locationName) return "Unknown Location";
  return locationName.split(",")[0].trim();
}

export function formatCoords(lat, lon) {
  if (lat == null || lon == null) return "Unknown";
  return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
}
