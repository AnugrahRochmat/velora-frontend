import { enableAutoUnmount, flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aRide } from './a-ride';
import { openRides, rides } from './rides-app';

enableAutoUnmount(afterEach);

beforeEach(() => {
  vi.stubEnv('TZ', 'UTC');
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  vi.setSystemTime(new Date('2026-11-22T12:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('opening a ride (AC-10)', () => {
  const twoOnOneDay = [
    aRide({ id: 2, startedAt: '2026-11-21T17:00:00Z', distanceKm: 22.4 }),
    aRide({ id: 1, startedAt: '2026-11-21T08:00:00Z', distanceKm: 22.4 }),
  ];

  it('links only the date, named with the time of day and the distance', async () => {
    const { app, dates } = await openRides(twoOnOneDay);

    expect(app.findAll('main a')).toHaveLength(2);
    expect(dates().map((link) => link.text())).toEqual(['Sat 21 Nov', 'Sat 21 Nov']);
    expect(dates().map((link) => link.attributes('href'))).toEqual(['/rides/2', '/rides/1']);
    expect(dates().map((link) => link.attributes('aria-label'))).toEqual([
      'Sat 21 Nov, Late afternoon, 22.4 km',
      'Sat 21 Nov, Morning, 22.4 km',
    ]);
  });

  it('opens the not-ready Ride page, with Rides marked and focus on the heading', async () => {
    const { app, router, heading, menuLink, openRide } = await openRides(twoOnOneDay);

    await openRide(1);

    expect(router.currentRoute.value.path).toBe('/rides/1');
    expect(heading().text()).toBe('Ride');
    expect(app.get('main').text()).toContain('This page isn’t ready yet.');
    expect(app.findAll('main button').map((part) => part.text())).toEqual(['Import rides']);
    expect(menuLink('Rides').attributes('aria-current')).toBe('page');
    expect(app.findAll('nav [aria-current]')).toHaveLength(1);
    expect(document.title).toBe('Ride · Velora');
    expect(document.activeElement).toBe(heading().element);
  });

  it.each(['/rides/12', '/rides/999999'])('shows it at the address %s', async (address) => {
    const { router, heading } = await openRides(twoOnOneDay, address);

    expect(router.currentRoute.value.path).toBe(address);
    expect(heading().text()).toBe('Ride');
    expect(document.activeElement).toBe(document.body);
  });
});

describe('the list as it was left (AC-11)', () => {
  /** Sorted by distance, shortest first, 25 km and more, 24 rows. */
  async function arranged() {
    const opened = await openRides(rides(40));
    await opened.sortBy('distance');
    await opened.sortBy('distance');
    await opened.filter('Distance', '25–40 km');
    await opened.filter('Climbing', 'Over 50 m');
    await opened.press('Show more rides');
    return opened;
  }

  function expectAsArranged({ app, distances }: Awaited<ReturnType<typeof arranged>>) {
    expect(app.findAll('main [aria-pressed="true"]').map((part) => part.text())).toEqual([
      '25–40 km',
      'Over 50 m',
    ]);
    expect(app.get('th[aria-sort="ascending"]').text()).toContain('Distance');
    expect(distances()).toHaveLength(16);
    expect(distances()[0]).toBe('25.0 km');
  }

  it('is kept after opening a ride and going Back, with focus on its date', async () => {
    const opened = await arranged();
    await opened.openRide(3);

    await opened.back();

    expectAsArranged(opened);
    expect(document.activeElement).toBe(opened.dates()[3]?.element);
  });

  it('keeps the number of rows', async () => {
    const { rows, press, openRide, back, dates } = await openRides();
    await press('Show older rides');
    await openRide(20);

    await back();

    expect(rows()).toBe(24);
    expect(document.activeElement).toBe(dates()[20]?.element);
  });

  it('is kept after visiting another page through the menu, with focus on the heading', async () => {
    const opened = await arranged();
    await opened.choose('Settings');

    await opened.choose('Rides');

    expectAsArranged(opened);
    expect(document.activeElement).toBe(opened.heading().element);
  });

  it('focuses the heading when the menu leads back from a ride', async () => {
    const opened = await arranged();
    await opened.openRide(3);

    await opened.choose('Rides');

    expectAsArranged(opened);
    expect(document.activeElement).toBe(opened.heading().element);
  });

  it('focuses the heading on Back from a page that is not a ride', async () => {
    const opened = await arranged();
    await opened.choose('Settings');

    await opened.back();

    expectAsArranged(opened);
    expect(document.activeElement).toBe(opened.heading().element);
  });

  it('focuses the heading on Back when the ride is no longer among the rows shown', async () => {
    const { openRide, choose, back, velora, heading } = await openRides();
    await openRide(11);
    // A newer ride arrives, and another visit to Rides pushes the opened one off the 12 rows.
    velora.rides.unshift(aRide({ id: 99, startedAt: '2026-11-22T08:00:00Z' }));
    await choose('Rides');
    await back();

    await back();

    expect(heading().text()).toBe('Rides');
    expect(document.activeElement).toBe(heading().element);
  });

  it('focuses the heading on Back from the address of a ride that is not listed', async () => {
    const { router, back, heading } = await openRides();
    await router.push('/rides/999999');

    await back();

    expect(document.activeElement).toBe(heading().element);
  });

  it('shows the held rows at once and updates them in place', async () => {
    const { app, velora, openRide, back, rows } = await openRides(rides(3));
    await openRide(0);
    velora.rides.unshift(aRide({ id: 4, startedAt: '2026-11-22T08:00:00Z' }));
    velora.holdRides();

    await back();
    expect(rows()).toBe(3);
    expect(app.get('main').text()).not.toContain('Loading your rides');

    velora.answerRides();
    await flushPromises();
    expect(rows()).toBe(4);
    expect(app.get('main').text()).toContain('4 rides since October.');
  });

  it('is kept while Velora is stopped and starts again', async () => {
    const opened = await arranged();
    const wait = async () => {
      await vi.advanceTimersByTimeAsync(5000);
      await flushPromises();
    };

    opened.velora.stop();
    await wait();
    expect(opened.app.find('table').exists()).toBe(false);
    opened.velora.start();
    await wait();

    expectAsArranged(opened);
  });

  it('is the default again after a reload', async () => {
    const first = await arranged();
    first.app.unmount();

    const { app, rows } = await openRides(rides(40));

    expect(app.findAll('main [aria-pressed="true"]').map((part) => part.text())).toEqual([
      'Any',
      'Any',
    ]);
    expect(app.get('th[aria-sort="descending"]').text()).toContain('Ride');
    expect(rows()).toBe(12);
  });
});
