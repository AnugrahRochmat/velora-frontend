import { vi } from 'vitest';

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

/** Stands in for the backend behind `fetch`, and can be stopped and started. */
export function fakeVelora() {
  let behaviour = running;
  const fetch = vi.fn((_address: string, init?: RequestInit) => behaviour(init?.signal));
  vi.stubGlobal('fetch', fetch);
  return {
    fetch,
    start: () => (behaviour = running),
    stop: () => (behaviour = stopped),
    hang: () => (behaviour = hung),
    answerWith: (status: number, body: unknown) =>
      (behaviour = () => Promise.resolve(answer(status, body))),
  };
}
