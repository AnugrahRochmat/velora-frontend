import { enableAutoUnmount, flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openVelora } from './app';
import { rides } from './rides-app';
import { fakeVelora } from './velora';

enableAutoUnmount(afterEach);

beforeEach(() => {
  vi.stubEnv('TZ', 'UTC');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Back after the ride’s page was reloaded (AC-11)', () => {
  /** The ride's page, freshly loaded, with Rides behind it. The list is not there yet. */
  async function reloadedRide(id: number) {
    const velora = fakeVelora();
    velora.rides.push(...rides(30));
    const opened = await openVelora(`/rides/${String(id)}`, { velora, earlier: '/rides' });
    velora.holdRides();
    opened.router.back();
    await flushPromises();
    const answer = async () => {
      velora.answerRides();
      await flushPromises();
    };
    const date = (rideId: number) => opened.app.get(`a[data-ride-id="${String(rideId)}"]`).element;
    return { ...opened, velora, answer, date };
  }

  it.each([
    ['first', 30],
    ['twelfth', 19],
  ])('focuses the date of the %s row once the list is there', async (_row, id) => {
    const { app, answer, date } = await reloadedRide(id);

    await answer();

    expect(app.findAll('tbody tr')).toHaveLength(12);
    expect(document.activeElement).toBe(date(id));
  });

  it('focuses the heading when the ride is not among the default rows', async () => {
    const { heading, answer } = await reloadedRide(2);

    await answer();

    expect(document.activeElement).toBe(heading().element);
  });

  it('focuses the heading when the list cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { velora, heading, answer } = await reloadedRide(30);
    velora.failRides(true);

    await answer();

    expect(document.activeElement).toBe(heading().element);
  });

  it('leaves focus where the user has moved it in the meantime', async () => {
    const { menuLink, answer } = await reloadedRide(30);
    const link = menuLink('Home').element as HTMLElement;
    link.focus();

    await answer();

    expect(document.activeElement).toBe(link);
  });
});
