import type { operations, paths } from './schema';

type HealthBody = operations['getHealth']['responses'][200]['content']['application/json'];

const HEALTH_PATH = '/api/health' satisfies keyof paths;

/** How Velora names itself. The type makes a change of the contract fail the type check. */
export const VELORA_APP: HealthBody['app'] = 'velora';

/** The answer as it came. Fails when there is none, or when its body is not JSON. */
export async function getHealth(signal: AbortSignal) {
  const response = await fetch(HEALTH_PATH, { cache: 'no-store', signal });
  const body: unknown = await response.json();
  return { status: response.status, body };
}
