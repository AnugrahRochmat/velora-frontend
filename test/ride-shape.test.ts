import { describe, expect, it } from 'vitest';
import type { RideShape } from '../src/contract';
import { shapeHeight, shapePath, shapeWidth } from '../src/logic/ride-shape';

/** A shape from pairs of share of the distance and metres above the lowest point. */
const shape = (reliefM: number, ...points: [number, number][]): RideShape => ({
  reliefM,
  points: points.map(([distanceShare, aboveLowestM]) => ({ distanceShare, aboveLowestM })),
});

/** The table in flow.md 4.3. */
const DRAWN = [
  { distanceKm: 30, reliefM: 0, width: 57, height: 3 },
  { distanceKm: 1.9, reliefM: 10, width: 4, height: 7.1 },
  { distanceKm: 20, reliefM: 15, width: 38, height: 8.8 },
  { distanceKm: 26, reliefM: 28, width: 49, height: 12.2 },
  { distanceKm: 42, reliefM: 50, width: 80, height: 16.2 },
  { distanceKm: 42, reliefM: 100, width: 80, height: 21.1 },
  { distanceKm: 42, reliefM: 200, width: 80, height: 25.3 },
  { distanceKm: 65, reliefM: 400, width: 102, height: 28.2 },
  { distanceKm: 100, reliefM: 1000, width: 110, height: 30.4 },
  { distanceKm: 200, reliefM: 2000, width: 117, height: 31.2 },
];

describe('the width of a ride’s shape (AC-4)', () => {
  it.each(DRAWN)('is about $width px for $distanceKm km', ({ distanceKm, width }) => {
    expect(Math.round(shapeWidth(distanceKm))).toBe(width);
  });

  it.each([
    [0, 4],
    [2, 4],
    [50, 95],
    [50.1, 124 - 1450 / 50.1],
  ])('of %s km is %s px', (distanceKm, width) => {
    expect(shapeWidth(distanceKm)).toBeCloseTo(width, 10);
  });

  it('grows with the distance and stays inside the box', () => {
    const widths = [49.9, 50, 50.1, 300, 10_000].map(shapeWidth);

    expect(widths).toEqual([...widths].sort((a, b) => a - b));
    expect(widths.at(-1)).toBeLessThan(124);
  });
});

describe('the height of a ride’s shape (AC-4)', () => {
  it.each(DRAWN)('is $height px for $reliefM m', ({ reliefM, height }) => {
    expect(shapeHeight(reliefM)).toBeCloseTo(height, 1);
  });

  it('stays under 32 px however hilly the ride', () => {
    expect(shapeHeight(100_000)).toBeLessThan(32);
  });
});

describe('the drawing of a ride’s shape', () => {
  it('starts at the left and puts the lowest point 3 px above the baseline', () => {
    // 20 km is 38 px wide; 60 m is 3 + 29 / 2 = 17.5 px high.
    const path = shapePath(20, shape(60, [0, 0], [0.5, 60], [1, 30]));

    expect(path).toBe('M0 33 L0 30 L19 15.5 L38 22.8 L38 33 Z');
  });

  it('is a low bar for a completely flat ride', () => {
    expect(shapePath(30, shape(0, [0, 0], [1, 0]))).toBe('M0 33 L0 30 L57 30 L57 33 Z');
  });

  it('goes straight up where two points share a distance, as after a standstill', () => {
    const path = shapePath(20, shape(60, [0, 0], [0.5, 0], [0.5, 60], [1, 60]));

    expect(path).toBe('M0 33 L0 30 L19 30 L19 15.5 L38 15.5 L38 33 Z');
  });

  it('is nothing at all for a ride without elevation readings (AC-3)', () => {
    expect(shapePath(25, null)).toBeNull();
  });
});
