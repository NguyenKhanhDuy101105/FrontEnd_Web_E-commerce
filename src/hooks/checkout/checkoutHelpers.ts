import { BranchOpeningHours } from "@/src/services/customer/branchService";
import { MAX_DELIVERY_RADIUS_KM } from "@/src/utils/distance";

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

export function parseTimeToMinutes(timeStr: string): number | null {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
}

export function isNearOrOutsideClosingTime(
  openingHours?: BranchOpeningHours | null,
  bufferMinutes: number = 15,
  now: Date = new Date(),
): boolean {
  if (!openingHours) return false;

  const dayKey = DAY_KEYS[now.getDay()];
  const schedule =
    openingHours[dayKey] ||
    openingHours.mon ||
    openingHours.tue ||
    openingHours.wed ||
    openingHours.thu ||
    openingHours.fri ||
    openingHours.sat ||
    openingHours.sun;

  if (!schedule || !schedule.includes("-")) return false;

  const [openStr, closeStr] = schedule.split("-");
  const openMinutes = parseTimeToMinutes(openStr);
  const closeMinutes = parseTimeToMinutes(closeStr);

  if (openMinutes === null || closeMinutes === null) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  return (
    currentMinutes < openMinutes ||
    currentMinutes >= closeMinutes - bufferMinutes
  );
}

export function isOutOfDeliveryRadius(distanceKm: number): boolean {
  return distanceKm < 0 || distanceKm > MAX_DELIVERY_RADIUS_KM;
}

export function calculateShippingFeeByPolicy(
  distanceKm: number,
  subTotal: number,
): number {
  if (isOutOfDeliveryRadius(distanceKm)) {
    return 0;
  }

  const distanceBand =
    distanceKm <= 3
      ? 0
      : distanceKm <= 10
        ? 1
        : distanceKm <= 20
          ? 2
          : distanceKm <= 30
            ? 3
            : 4;

  if (subTotal < 300000) {
    return [10000, 20000, 30000, 40000, 40000][distanceBand];
  }
  if (subTotal <= 500000) {
    return [0, 10000, 15000, 20000, 20000][distanceBand];
  }
  return [0, 0, 0, 0, 20000][distanceBand];
}
