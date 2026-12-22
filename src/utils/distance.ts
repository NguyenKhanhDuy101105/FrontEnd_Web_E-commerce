export const MAX_DELIVERY_RADIUS_KM = 40;

export function isValidCoordinates(
  lat?: number | null,
  lng?: number | null,
): boolean {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    !Number.isNaN(lat) &&
    !Number.isNaN(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  if (!isValidCoordinates(lat1, lon1) || !isValidCoordinates(lat2, lon2)) {
    return 0;
  }

  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const rLat1 = toRad(lat1);
  const rLat2 = toRad(lat2);
  const dLat = rLat2 - rLat1;
  const dLon = toRad(lon2 - lon1);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const haversine =
    sinLat * sinLat + Math.cos(rLat1) * Math.cos(rLat2) * sinLon * sinLon;

  return R * 2 * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

export function formatDistanceKm(distanceKm: number): string {
  return `${(Math.round(distanceKm * 10) / 10).toLocaleString("vi-VN")} km`;
}
