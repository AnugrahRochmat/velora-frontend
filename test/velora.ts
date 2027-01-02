import { vi } from 'vitest';
import type { Ride } from '../src/contract';

type Behaviour = (signal: AbortSignal | null | undefined) => Promise<unknown>;

const answer = (status: number, body: unknown) => ({ status, json: () => Promise.resolve(body) });

const running: Behaviour = () => Promise.resolve(answer(200, { app: 'velora' }));
const stopped: Behaviour = () => Promise.reject(new TypeError('Failed to fetch'));
/** Accepts the request and never answers, until the asker gives up. */
const hung: Behaviour = (signal) =>
  new Promise((_, reject) => {
    signal?.addEventListener('abort', () => {
      reject(new DOMException('Given up', 'AbortError'));
    });
  });

/** The saved rides, as the ride list asks for them. A test can hold back or fail the answer. */
function fakeRideList() {
  const rides: Ride[] = [];
  const held: (() => void)[] = [];
  const settings = { isHeld: false, isFailing: false };

  async function answerList() {
    if (settings.isHeld) await new Promise<void>((resolve) => held.push(resolve));
    const status = settings.isFailing ? 500 : 200;
    const body = settings.isFailing ? { message: 'broken' } : { rides: [...rides] };
    return { ok: status === 200, ...answer(status, body) };
  }

  const controls = {
    rides,
    holdRides: () => (settings.isHeld = true),
    failRides: (isFailing: boolean) => (settings.isFailing = isFailing),
    /** Answers the asks that are waiting, and stops holding. */
    answerRides: () => {
      settings.isHeld = false;
      held.splice(0).forEach((release) => {
        release();
      });
    },
  };
  return { answer: answerList, controls };
}

/** Stands in for the backend behind `fetch`, and can be stopped and started. */
export function fakeVelora() {
  let behaviour = running;
  const rideList = fakeRideList();
  const fetch = vi.fn((address: string, init?: RequestInit) => {
    const isListAsked = address === '/api/rides' && behaviour === running;
    return isListAsked ? rideList.answer() : behaviour(init?.signal);
  });
  vi.stubGlobal('fetch', fetch);
  return {
    fetch,
    ...rideList.controls,
    rideRequests: () => fetch.mock.calls.filter(([path]) => path === '/api/rides'),
    start: () => (behaviour = running),
    stop: () => (behaviour = stopped),
    hang: () => (behaviour = hung),
    answerWith: (status: number, body: unknown) =>
      (behaviour = () => Promise.resolve(answer(status, body))),
  };
}
