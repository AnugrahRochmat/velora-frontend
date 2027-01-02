/**
 * How a ride's shape is drawn (flow.md 4.3). The scale is fixed, so a ride's shape does not
 * depend on the other rides. Velora sends the points ready to draw.
 */
import type { RideShape } from '../contract';

/** The box every shape is drawn in, in px. */
export const SHAPE_BOX = { width: 124, height: 34 };

const BASELINE_Y = 33;
/** Also the height of a flat ride, and of the lowest point of every ride. */
const LOWEST_HEIGHT = 3;
const MIN_WIDTH = 4;

/** Up to this distance the width grows evenly; longer rides are squeezed into the box. */
const EVEN_UP_TO_KM = 50;
const WIDTH_PER_KM = 1.9;
const SQUEEZE = 1450;

/** The height nears `LOWEST_HEIGHT + RISE` and reaches half of the rise at this relief. */
const RISE = 29;
const HALF_RISE_RELIEF_M = 60;

export function shapeWidth(distanceKm: number): number {
  if (distanceKm > EVEN_UP_TO_KM) return SHAPE_BOX.width - SQUEEZE / distanceKm;
  return Math.max(MIN_WIDTH, WIDTH_PER_KM * distanceKm);
}

/** Height of the highest point above the baseline. */
export const shapeHeight = (reliefM: number) =>
  LOWEST_HEIGHT + (RISE * reliefM) / (reliefM + HALF_RISE_RELIEF_M);

const coordinate = (value: number) => String(Math.round(value * 10) / 10);

/** The filled area as an SVG path, or `null` when there is nothing to draw (AC-3). */
export function shapePath(distanceKm: number, shape: RideShape | null): string | null {
  if (!shape) return null;
  const { reliefM, points } = shape;
  const width = shapeWidth(distanceKm);
  const rise = shapeHeight(reliefM) - LOWEST_HEIGHT;
  const line = points.map(({ distanceShare, aboveLowestM }) => {
    const shareOfRelief = reliefM === 0 ? 0 : aboveLowestM / reliefM;
    const y = BASELINE_Y - LOWEST_HEIGHT - shareOfRelief * rise;
    return `L${coordinate(distanceShare * width)} ${coordinate(y)}`;
  });
  const baseline = String(BASELINE_Y);
  return `M0 ${baseline} ${line.join(' ')} L${coordinate(width)} ${baseline} Z`;
}
