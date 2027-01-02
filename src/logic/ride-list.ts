/** What the ride list shows of the saved rides, and in which order. */
import type { Ride } from '../contract';
import { shapePath } from './ride-shape';
import {
  dateParts,
  distanceText,
  oneDecimal,
  rideDate,
  ridingTime,
  timeOfDay,
} from './ride-values';

export interface ShownValue {
  number: string;
  unit?: string;
}

const shown = (number: string, unit?: string): ShownValue => ({ number, unit });

const recorded = (value: number | null, unit: string, write: (value: number) => string = String) =>
  value === null ? null : shown(write(value), unit);

/** One ride as its row writes it. `null` stands for a value that was not recorded (AC-3). */
export function rideRow(ride: Ride, now: Date, timeZone?: string) {
  const date = rideDate(ride.startedAt, now, timeZone);
  const partOfDay = timeOfDay(ride.startedAt, timeZone);
  return {
    id: ride.id,
    date,
    timeOfDay: partOfDay,
    /** Tells two rides of one day apart where only the date is read out. */
    linkName: `${date}, ${partOfDay}, ${distanceText(ride.distanceKm)}`,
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

/** "7 rides", "1 ride", "0 rides". */
export const rideCount = (count: number) => (count === 1 ? '1 ride' : `${String(count)} rides`);

/** AC-5. `rides` are newest first, so the oldest is the last. */
export function ridesSentence(rides: Ride[], now: Date, timeZone?: string): string | undefined {
  const oldest = rides.at(-1);
  if (!oldest) return undefined;
  const since = monthOf(oldest.startedAt, now, timeZone);
  return `${rideCount(rides.length)} since ${since}. Sort by any column, or filter to find one.`;
}

export const DISTANCE_CHOICES = [
  { value: 'any', label: 'Any' },
  { value: 'under25', label: 'Under 25 km' },
  { value: 'from25to40', label: '25–40 km' },
  { value: 'over40', label: 'Over 40 km' },
] as const;

export const CLIMBING_CHOICES = [
  { value: 'any', label: 'Any' },
  { value: 'over50', label: 'Over 50 m' },
  { value: 'over200', label: 'Over 200 m' },
] as const;

export interface RideFilters {
  distance: (typeof DISTANCE_CHOICES)[number]['value'];
  climbing: (typeof CLIMBING_CHOICES)[number]['value'];
}

export const ANY_FILTERS: RideFilters = { distance: 'any', climbing: 'any' };

const SHORT_BELOW_KM = 25;
const LONG_ABOVE_KM = 40;
const HILLY_ABOVE_M = 50;
const VERY_HILLY_ABOVE_M = 200;

// Velora sends the values as shown, so these are the filters "on the value as shown" (AC-8).
const DISTANCE_MATCHES: Record<RideFilters['distance'], (distanceKm: number) => boolean> = {
  any: () => true,
  under25: (km) => km < SHORT_BELOW_KM,
  from25to40: (km) => km >= SHORT_BELOW_KM && km <= LONG_ABOVE_KM,
  over40: (km) => km > LONG_ABOVE_KM,
};

/** A ride with climbing not recorded matches only "Any". */
const CLIMBING_MATCHES: Record<RideFilters['climbing'], (climbingM: number | null) => boolean> = {
  any: () => true,
  over50: (m) => m !== null && m > HILLY_ABOVE_M,
  over200: (m) => m !== null && m > VERY_HILLY_ABOVE_M,
};

export function filterRides(rides: Ride[], { distance, climbing }: RideFilters): Ride[] {
  return rides.filter(
    (ride) =>
      DISTANCE_MATCHES[distance](ride.distanceKm) && CLIMBING_MATCHES[climbing](ride.climbingM),
  );
}

const startTime = (ride: Ride) => Date.parse(ride.startedAt);

/** What each column is ordered by. `null` is a value that was not recorded. */
const SORT_VALUES = {
  date: startTime,
  distance: (ride: Ride) => ride.distanceKm,
  time: (ride: Ride) => ride.ridingSeconds,
  speed: (ride: Ride) => ride.averageSpeedKmh,
  heartRate: (ride: Ride) => ride.averageHeartRateBpm,
  cadence: (ride: Ride) => ride.averageCadenceRpm,
  climbing: (ride: Ride) => ride.climbingM,
};

export type SortColumn = keyof typeof SORT_VALUES;

export interface Sort {
  column: SortColumn;
  direction: 'descending' | 'ascending';
}

/** Newest (for Ride) or largest first. */
export const NEWEST_FIRST: Sort = { column: 'date', direction: 'descending' };

/** The order after a heading is selected (AC-7). */
export function nextSort(current: Sort, column: SortColumn): Sort {
  const isReversing = current.column === column && current.direction === 'descending';
  return { column, direction: isReversing ? 'ascending' : 'descending' };
}

/** AC-7: equal values are newest first, and rides without the value come last, both ways. */
export function sortRides(rides: Ride[], { column, direction }: Sort): Ride[] {
  const valueOf = SORT_VALUES[column];
  const sign = direction === 'ascending' ? 1 : -1;
  return [...rides].sort((first, second) => {
    const a = valueOf(first);
    const b = valueOf(second);
    const newestFirst = startTime(second) - startTime(first);
    if (a === null || b === null) return Number(a === null) - Number(b === null) || newestFirst;
    return sign * (a - b) || newestFirst;
  });
}

/** The list starts at this many rows, and each press asks for as many more (AC-6). */
export const ROWS_PER_PRESS = 12;

/** What the user has made of the list. Kept while the tab stays open (AC-11). */
export interface ListView {
  sort: Sort;
  filters: RideFilters;
  /** Kept through sorting and filtering, also when fewer rides match (AC-6). */
  rowsAsked: number;
}

export const DEFAULT_VIEW: ListView = {
  sort: NEWEST_FIRST,
  filters: ANY_FILTERS,
  rowsAsked: ROWS_PER_PRESS,
};

/** The next rows are older rides only when the list is newest first. */
export function moreRowsLabel({ column, direction }: Sort): string {
  const isNewestFirst = column === NEWEST_FIRST.column && direction === NEWEST_FIRST.direction;
  return isNewestFirst ? 'Show older rides' : 'Show more rides';
}

/** What a screen reader hears after more rows are added. */
export const showingText = (shownCount: number, matchingCount: number) =>
  `Showing ${String(shownCount)} of ${rideCount(matchingCount)}`;
