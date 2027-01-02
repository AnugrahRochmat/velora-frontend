import type { Ride } from '../contract';
import { RefusedRequest } from './refused-request';
import type { operations, paths } from './schema';

type RidesBody = operations['listRides']['responses'][200]['content']['application/json'];

const RIDES_PATH = '/api/rides' satisfies keyof paths;

/** Every saved ride, newest first. */
export async function getRides(): Promise<Ride[]> {
  const response = await fetch(RIDES_PATH, { cache: 'no-store' });
  if (!response.ok) throw new RefusedRequest(RIDES_PATH, response.status);
  const { rides } = (await response.json()) as RidesBody;
  return rides;
}
