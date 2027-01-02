import { enableAutoUnmount, flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ride } from '../src/contract';
import { aRide } from './a-ride';
import { openVelora } from './app';
import { fakeVelora } from './velora';

enableAutoUnmount(afterEach);

beforeEach(() => {
  vi.stubEnv('TZ', 'UTC');
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-22T12:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function open(rides: Ride[]) {
  const velora = fakeVelora();
  velora.rides.push(...rides);
  const opened = await openVelora('/rides', { velora });
  const texts = (selector: string) => opened.app.findAll(selector).map((part) => part.text());
  const main = () => opened.app.get('main').text();
  return { ...opened, velora, texts, main };
}

const SENTENCE = '2 rides since June. Sort by any column, or filter to find one.';
const TWO_RIDES = [
  aRide({ id: 2 }),
  aRide({ id: 1, startedAt: '2026-06-03T17:00:00Z', distanceKm: 25, ridingSeconds: 2998 }),
];

describe('the list (AC-1, AC-2)', () => {
  it('has the drawn columns, with plain headings', async () => {
    const { app, texts } = await open(TWO_RIDES);

    expect(texts('thead th[scope="col"]')).toEqual([
      'Ride',
      'Profile',
      'Distance',
      'Time',
      'Speed',
      'Heart rate',
      'Cadence',
      'Climbing',
    ]);
    expect(app.find('thead button').exists()).toBe(false);
    expect(app.find('thead [aria-sort]').exists()).toBe(false);
    expect(app.find('tbody a').exists()).toBe(false);
  });

  it('shows one row per ride, in the order Velora sends, newest first', async () => {
    const { app } = await open(TWO_RIDES);

    const rows = app
      .findAll('tbody tr')
      .map((row) => row.findAll('th, td').map((cell) => cell.text()));
    expect(rows).toEqual([
      ['Sat 21 NovMorning', '', '42.3 km', '1:38:20', '25.8 km/h', '145 bpm', '81 rpm', '310 m'],
      [
        'Wed 3 JunLate afternoon',
        '',
        '25.0 km',
        '49:58',
        '25.8 km/h',
        '145 bpm',
        '81 rpm',
        '310 m',
      ],
    ]);
    expect(app.findAll('tbody th[scope="row"]')).toHaveLength(2);
  });

  it('says "not recorded" for a value that was never recorded (AC-3)', async () => {
    const { texts } = await open([
      aRide({
        averageSpeedKmh: null,
        averageHeartRateBpm: null,
        averageCadenceRpm: null,
        climbingM: null,
      }),
    ]);

    expect(texts('tbody td').slice(3)).toEqual(Array<string>(4).fill('not recorded'));
  });

  it('draws each ride’s shape, hidden from screen readers (AC-4)', async () => {
    const { app } = await open(TWO_RIDES);

    const drawings = app.findAll('tbody td svg');
    expect(drawings).toHaveLength(2);
    expect(drawings.map((drawing) => drawing.attributes('aria-hidden'))).toEqual(['true', 'true']);
    // 42.3 km is 80.4 px wide and 25 km is 47.5 px: one scale for all rides.
    expect(drawings.map((drawing) => drawing.get('path').attributes('d'))).toEqual([
      'M0 33 L0 30 L80.4 15.5 L80.4 33 Z',
      'M0 33 L0 30 L47.5 15.5 L47.5 33 Z',
    ]);
  });

  it('says "not recorded" and draws nothing without elevation readings (AC-3)', async () => {
    const { app } = await open([aRide({ shape: null })]);

    expect(app.get('tbody td').text()).toBe('not recorded');
    expect(app.find('tbody svg').exists()).toBe(false);
  });

  it('says above the list how many rides there are and since when (AC-5)', async () => {
    const { texts } = await open(TWO_RIDES);

    expect(texts('main p')).toEqual([SENTENCE]);
  });

  it('is asked for without a cached answer', async () => {
    const { velora } = await open(TWO_RIDES);

    expect(velora.rideRequests()).toEqual([['/api/rides', { cache: 'no-store' }]]);
  });
});

describe('no rides (AC-13)', () => {
  it('says so and points to Import rides, with no table and no sentence', async () => {
    const { app, texts } = await open([]);

    expect(texts('main h2')).toEqual(['No rides yet.']);
    expect(texts('main p')).toEqual([
      'Press Import rides to add the .fit files from your bike computer. Every ride will be listed here.',
    ]);
    expect(texts('main button')).toEqual(['Import rides']);
    expect(app.find('main table').exists()).toBe(false);
    expect(app.find('main a').exists()).toBe(false);
  });
});

describe('loading and failing (AC-14)', () => {
  it('shows placeholders while the rides load, never the no-rides message', async () => {
    const velora = fakeVelora();
    velora.holdRides();
    const { app } = await openVelora('/rides', { velora });

    expect(app.get('main [role="status"]').text()).toBe('Loading your rides');
    expect(app.findAll('main [role="status"] [aria-hidden="true"] > *')).toHaveLength(8);
    expect(app.get('h1').text()).toBe('Rides');
    expect(app.get('main').text()).not.toContain('No rides yet.');
  });

  it('says when they cannot be loaded, and loads them on "Try again"', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const velora = fakeVelora();
    velora.rides.push(aRide());
    velora.failRides(true);
    const { app } = await openVelora('/rides', { velora });

    expect(app.get('main [role="alert"]').text()).toContain('This page couldn’t load.');
    expect(app.get('main').text()).not.toContain('No rides yet.');
    velora.failRides(false);
    await app.get('main [role="alert"] ~ button').trigger('click');
    await flushPromises();

    expect(app.findAll('tbody tr')).toHaveLength(1);
  });
});

describe('opening Rides again (AC-12)', () => {
  it('shows a ride added in the meantime, after placeholders', async () => {
    const { velora, app, choose, main } = await open(TWO_RIDES);
    await choose('Settings');
    velora.rides.unshift(aRide({ id: 3, startedAt: '2026-11-22T06:00:00Z' }));

    velora.holdRides();
    await choose('Rides');
    expect(main()).toContain('Loading your rides');

    velora.answerRides();
    await flushPromises();
    expect(app.findAll('tbody tr')).toHaveLength(3);
    expect(main()).toContain('3 rides since June.');
  });
});
