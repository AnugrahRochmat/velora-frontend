/** What the ride list shows of the saved rides. */
import type { Ride } from '../contract';
import { shapePath } from './ride-shape';
import { dateParts, oneDecimal, rideDate, ridingTime, timeOfDay } from './ride-values';

export interface ShownValue {
  number: string;
  unit?: string;
}

const shown = (number: string, unit?: string): ShownValue => ({ number, unit });

const recorded = (value: number | null, unit: string, write: (value: number) => string = String) =>
  value === null ? null : shown(write(value), unit);

/** One ride as its row writes it. `null` stands for a value that was not recorded (AC-3). */
export function rideRow(ride: Ride, now: Date, timeZone?: string) {
  return {
    id: ride.id,
    date: rideDate(ride.startedAt, now, timeZone),
    timeOfDay: timeOfDay(ride.startedAt, timeZone),
    profile: shapePath(ride.distanceKm, ride.shape),
    distance: shown(oneDecimal(ride.distanceKm), 'km'),
    time: shown(ridingTime(ride.ridingSeconds)),
    speed: recorded(ride.averageSpeedKmh, 'km/h', oneDecimal),
    heartRate: recorded(ride.averageHeartRateBpm, 'bpm'),
    cadence: recorded(ride.averageCadenceRpm, 'rpm'),
    climbing: recorded(ride.climbingM, 'm'),
  };
}

export type RideRow = ReturnType<typeof rideRow>;

/** "June", or "June 2025" for a month of another year than the current one. */
function monthOf(startedAt: string, now: Date, timeZone?: string): string {
  const start = new Date(startedAt);
  const month = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone }).format(start);
  const { year } = dateParts(start, timeZone);
  return year === dateParts(now, timeZone).year ? month : `${month} ${year}`;
}

/** AC-5. `rides` are newest first, so the oldest is the last. */
export function ridesSentence(rides: Ride[], now: Date, timeZone?: string): string | undefined {
  const oldest = rides.at(-1);
  if (!oldest) return undefined;
  const count = rides.length === 1 ? '1 ride' : `${String(rides.length)} rides`;
  const since = monthOf(oldest.startedAt, now, timeZone);
  return `${count} since ${since}. Sort by any column, or filter to find one.`;
}
