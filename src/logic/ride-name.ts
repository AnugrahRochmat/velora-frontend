/** One added ride, such as "Sat 21 Nov, 22.4 km". The year shows when it is not this year. */
export function rideName(
  ride: { startedAt: string; distanceKm: number },
  now: Date,
  timeZone?: string,
): string {
  const start = dateParts(new Date(ride.startedAt), timeZone);
  const isThisYear = start.year === dateParts(now, timeZone).year;
  const year = isThisYear ? '' : ` ${start.year}`;
  return `${start.weekday} ${start.day} ${start.month}${year}, ${ride.distanceKm.toFixed(1)} km`;
}

/** Put together by hand: the short month names of "en-US" are the drawn ones ("Sep", not "Sept"). */
function dateParts(date: Date, timeZone: string | undefined) {
  const parts = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone,
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? '';
  return { weekday: part('weekday'), day: part('day'), month: part('month'), year: part('year') };
}
