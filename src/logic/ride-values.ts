/**
 * A ride's values as they are written, in the list and in the import panel. Velora sends the
 * numbers already rounded; nothing is rounded here.
 */

export const NOT_RECORDED = 'not recorded';

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;

/** From which hour of the day each name counts. Before the first one it is still night. */
const TIMES_OF_DAY = [
  { fromHour: 22, name: 'Night' },
  { fromHour: 19, name: 'Evening' },
  { fromHour: 16, name: 'Late afternoon' },
  { fromHour: 12, name: 'Afternoon' },
  { fromHour: 5, name: 'Morning' },
];

/** For distance and speed, which always show one decimal: 25 is written "25.0". */
export const oneDecimal = (value: number) => value.toFixed(1);

/** "22.5 km". */
export const distanceText = (distanceKm: number) => `${oneDecimal(distanceKm)} km`;

/** "49:58" under an hour, "1:38:20" from an hour. */
export function ridingTime(ridingSeconds: number): string {
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  const seconds = twoDigits(ridingSeconds % SECONDS_PER_MINUTE);
  const allMinutes = Math.floor(ridingSeconds / SECONDS_PER_MINUTE);
  const hours = Math.floor(allMinutes / MINUTES_PER_HOUR);
  const minutes = allMinutes % MINUTES_PER_HOUR;
  if (hours === 0) return `${String(minutes)}:${seconds}`;
  return `${String(hours)}:${twoDigits(minutes)}:${seconds}`;
}

/**
 * The parts of a date in the computer's time zone, which `timeZone` replaces in tests. Put
 * together by hand: the short month names of "en-US" are the drawn ones ("Sep", not "Sept").
 */
export function dateParts(date: Date, timeZone?: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? '';
  return {
    weekday: part('weekday'),
    day: part('day'),
    month: part('month'),
    year: part('year'),
    hour: Number(part('hour')),
  };
}

/** "Sat 21 Nov"; with the year when it is not the current one. */
export function rideDate(startedAt: string, now: Date, timeZone?: string): string {
  const start = dateParts(new Date(startedAt), timeZone);
  const isThisYear = start.year === dateParts(now, timeZone).year;
  const year = isThisYear ? '' : ` ${start.year}`;
  return `${start.weekday} ${start.day} ${start.month}${year}`;
}

export function timeOfDay(startedAt: string, timeZone?: string): string {
  const { hour } = dateParts(new Date(startedAt), timeZone);
  return TIMES_OF_DAY.find(({ fromHour }) => hour >= fromHour)?.name ?? 'Night';
}
