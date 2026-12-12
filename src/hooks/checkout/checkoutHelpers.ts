import { BranchOpeningHours } from "@/src/services/customer/branchService";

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

export function calculateShippingFeeByPolicy(
  distanceKm: number,
  subTotal: number,
): number {
  let baseFee = 10000;
  if (distanceKm <= 5) {
    baseFee = 10000;
  } else if (distanceKm <= 15) {
    baseFee = 20000;
  } else if (distanceKm <= 30) {
    baseFee = 30000;
  } else {
    baseFee = 40000;
  }

  if (subTotal < 300000) {
    return baseFee;
  }

  if (subTotal <= 500000) {
    if (distanceKm <= 5) return 0;
    return Math.round(baseFee * 0.5);
  }

  if (distanceKm <= 30) {
    return 0;
  }
  return 20000;
}
