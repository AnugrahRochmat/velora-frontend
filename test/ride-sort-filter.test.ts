import { describe, expect, it } from 'vitest';
import type { Ride } from '../src/contract';
import {
  ANY_FILTERS,
  filterRides,
  NEWEST_FIRST,
  nextSort,
  rideCount,
  sortRides,
  type RideFilters,
  type Sort,
  type SortColumn,
} from '../src/logic/ride-list';
import { aRide } from './a-ride';

const ids = (rides: Ride[]) => rides.map((ride) => ride.id);

describe('the Distance filter (AC-8), on the distance as shown', () => {
  const rides = [24.9, 25, 40, 40.1].map((distanceKm, id) => aRide({ id, distanceKm }));
  const matching = (distance: RideFilters['distance']) =>
    filterRides(rides, { ...ANY_FILTERS, distance }).map((ride) => ride.distanceKm);

  it.each([
    ['any', [24.9, 25, 40, 40.1]],
    ['under25', [24.9]],
    ['from25to40', [25, 40]],
    ['over40', [40.1]],
  ] as const)('%s keeps %j', (distance, kept) => {
    expect(matching(distance)).toEqual(kept);
  });
});

describe('the Climbing filter (AC-8)', () => {
  const rides = [null, 0, 50, 51, 200, 201].map((climbingM, id) => aRide({ id, climbingM }));
  const matching = (climbing: RideFilters['climbing']) =>
    filterRides(rides, { ...ANY_FILTERS, climbing }).map((ride) => ride.climbingM);

  it.each([
    ['any', [null, 0, 50, 51, 200, 201]],
    ['over50', [51, 200, 201]],
    ['over200', [201]],
  ] as const)('%s keeps %j', (climbing, kept) => {
    expect(matching(climbing)).toEqual(kept);
  });
});

describe('both filters (AC-8)', () => {
  it('lists only the rides that match both', () => {
    const rides = [
      aRide({ id: 1, distanceKm: 30, climbingM: 40 }),
      aRide({ id: 2, distanceKm: 30, climbingM: 300 }),
      aRide({ id: 3, distanceKm: 60, climbingM: 300 }),
    ];

    expect(ids(filterRides(rides, { distance: 'from25to40', climbing: 'over200' }))).toEqual([2]);
  });
});

describe('the count (AC-8)', () => {
  it.each([
    [0, '0 rides'],
    [1, '1 ride'],
    [7, '7 rides'],
  ])('writes %i as "%s"', (count, text) => {
    expect(rideCount(count)).toBe(text);
  });
});

describe('sorting (AC-7)', () => {
  const sorted = (rides: Ride[], column: SortColumn, direction: Sort['direction']) =>
    ids(sortRides(rides, { column, direction }));

  const COLUMNS = [
    ['distance', 'distanceKm'],
    ['time', 'ridingSeconds'],
    ['speed', 'averageSpeedKmh'],
    ['heartRate', 'averageHeartRateBpm'],
    ['cadence', 'averageCadenceRpm'],
    ['climbing', 'climbingM'],
  ] as const;

  it.each(COLUMNS)('orders by %s, both ways', (column, field) => {
    // 9 and 100 would be the wrong way round if they were compared as text.
    const rides = [
      aRide({ id: 1, [field]: 20 }),
      aRide({ id: 2, [field]: 100 }),
      aRide({ id: 3, [field]: 9 }),
    ];

    expect(sorted(rides, column, 'descending')).toEqual([2, 1, 3]);
    expect(sorted(rides, column, 'ascending')).toEqual([3, 1, 2]);
  });

  it.each(COLUMNS)('puts equal values of %s newest first, both ways', (column, field) => {
    const rides = [
      aRide({ id: 1, [field]: 50, startedAt: '2026-06-01T08:00:00Z' }),
      aRide({ id: 2, [field]: 50, startedAt: '2026-08-01T08:00:00Z' }),
    ];

    expect(sorted(rides, column, 'descending')).toEqual([2, 1]);
    expect(sorted(rides, column, 'ascending')).toEqual([2, 1]);
  });

  it.each([
    ['speed', 'averageSpeedKmh'],
    ['heartRate', 'averageHeartRateBpm'],
    ['cadence', 'averageCadenceRpm'],
    ['climbing', 'climbingM'],
  ] as const)('puts rides without %s last both ways, newest first', (column, field) => {
    const rides = [
      aRide({ id: 1, [field]: null, startedAt: '2026-06-01T08:00:00Z' }),
      aRide({ id: 2, [field]: 0 }),
      aRide({ id: 3, [field]: null, startedAt: '2026-08-01T08:00:00Z' }),
      aRide({ id: 4, [field]: 5 }),
    ];

    expect(sorted(rides, column, 'descending')).toEqual([4, 2, 3, 1]);
    expect(sorted(rides, column, 'ascending')).toEqual([2, 4, 3, 1]);
  });

  it('orders Ride by the full start date and time, both ways', () => {
    const rides = [
      aRide({ id: 1, startedAt: '2026-11-21T08:00:00Z' }),
      aRide({ id: 2, startedAt: '2025-12-30T08:00:00Z' }),
      aRide({ id: 3, startedAt: '2026-11-21T08:00:01Z' }),
    ];

    expect(sorted(rides, 'date', 'descending')).toEqual([3, 1, 2]);
    expect(sorted(rides, 'date', 'ascending')).toEqual([2, 1, 3]);
  });

  it('leaves the given list as it was', () => {
    const rides = [aRide({ id: 1, distanceKm: 1 }), aRide({ id: 2, distanceKm: 2 })];

    sortRides(rides, { column: 'distance', direction: 'descending' });

    expect(ids(rides)).toEqual([1, 2]);
  });
});

describe('selecting a heading (AC-7)', () => {
  it('starts another column at the largest first', () => {
    expect(nextSort(NEWEST_FIRST, 'speed')).toEqual({ column: 'speed', direction: 'descending' });
  });

  it('reverses the sorted column each time', () => {
    const oldestFirst = nextSort(NEWEST_FIRST, 'date');

    expect(oldestFirst).toEqual({ column: 'date', direction: 'ascending' });
    expect(nextSort(oldestFirst, 'date')).toEqual(NEWEST_FIRST);
  });
});
