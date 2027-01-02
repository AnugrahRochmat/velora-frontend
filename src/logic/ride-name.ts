import { distanceText, rideDate } from './ride-values';

/** One added ride, such as "Sat 21 Nov, 22.4 km". */
export function rideName(
  ride: { startedAt: string; distanceKm: number },
  now: Date,
  timeZone?: string,
): string {
  return `${rideDate(ride.startedAt, now, timeZone)}, ${distanceText(ride.distanceKm)}`;
}
