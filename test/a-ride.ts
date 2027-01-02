import type { Ride } from '../src/contract';

/** A ride as Velora lists it, with invented values. */
export function aRide(changes: Partial<Ride> = {}): Ride {
  return {
    id: 1,
    startedAt: '2026-11-21T08:00:00Z',
    distanceKm: 42.3,
    ridingSeconds: 5900,
    averageSpeedKmh: 25.8,
    averageHeartRateBpm: 145,
    averageCadenceRpm: 81,
    climbingM: 310,
    shape: {
      reliefM: 60,
      points: [
        { distanceShare: 0, aboveLowestM: 0 },
        { distanceShare: 1, aboveLowestM: 60 },
      ],
    },
    ...changes,
  };
}
