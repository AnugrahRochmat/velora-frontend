import { enableAutoUnmount, flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ride } from '../src/contract';
import { aRide } from './a-ride';
import { openVelora } from './app';
import { fakeVelora } from './velora';

enableAutoUnmount(afterEach);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-22T12:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

const RIDES = [
  aRide({ id: 3, startedAt: '2026-11-21T08:00:00Z', distanceKm: 20, climbingM: 30 }),
  aRide({ id: 2, startedAt: '2026-11-20T08:00:00Z', distanceKm: 60, climbingM: null }),
  aRide({ id: 1, startedAt: '2026-11-19T08:00:00Z', distanceKm: 30, climbingM: 300 }),
];

async function open(rides: Ride[] = RIDES) {
  const velora = fakeVelora();
  velora.rides.push(...rides);
  const { app } = await openVelora('/rides', { velora });

  const distances = () => app.findAll('tbody td.distance').map((cell) => cell.text());
  const button = (scope: string, text: string) => {
    const found = app.findAll(`${scope} button`).find((candidate) => candidate.text() === text);
    if (!found) throw new Error(`No button "${text}" in ${scope}`);
    return found;
  };
  const heading = (name: string) => app.get(`thead button[aria-label="Sort by ${name}"]`);
  const filter = (group: 'Distance' | 'Climbing', choice: string) =>
    button(`[role="group"][aria-label="${group}"]`, choice);
  const press = async (control: { trigger: (event: string) => Promise<unknown> }) => {
    await control.trigger('click');
    await flushPromises();
  };
  const marked = () =>
    app.findAll('thead th[aria-sort]').map((th) => [th.text(), th.attributes('aria-sort')]);
  const pressed = () => app.findAll('main [aria-pressed="true"]').map((part) => part.text());
  const count = () => app.get('main span[role="status"]').text();
  return { app, velora, distances, button, heading, filter, press, marked, pressed, count };
}

describe('sorting (AC-7)', () => {
  it('has a button in every heading except Profile', async () => {
    const { app } = await open();

    expect(app.findAll('thead button').map((part) => part.attributes('aria-label'))).toEqual([
      'Sort by ride',
      'Sort by distance',
      'Sort by time',
      'Sort by speed',
      'Sort by heart rate',
      'Sort by cadence',
      'Sort by climbing',
    ]);
    expect(app.find('thead th.profile button').exists()).toBe(false);
  });

  it('starts newest first, marked on Ride', async () => {
    const { marked, distances } = await open();

    expect(marked()).toEqual([['Ride↓', 'descending']]);
    expect(distances()).toEqual(['20.0 km', '60.0 km', '30.0 km']);
  });

  it('orders by the selected column, and the other way when selected again', async () => {
    const { heading, press, marked, distances } = await open();

    await press(heading('distance'));
    expect(marked()).toEqual([['Distance↓', 'descending']]);
    expect(distances()).toEqual(['60.0 km', '30.0 km', '20.0 km']);

    await press(heading('distance'));
    expect(marked()).toEqual([['Distance↑', 'ascending']]);
    expect(distances()).toEqual(['20.0 km', '30.0 km', '60.0 km']);
  });

  it('keeps focus on the heading', async () => {
    const { heading, press } = await open();
    const speed = heading('speed');
    (speed.element as HTMLElement).focus();

    await press(speed);

    expect(document.activeElement).toBe(speed.element);
  });
});

describe('filtering (AC-8)', () => {
  it('has the two choices, both Any, and the count of all rides', async () => {
    const { app, pressed, count } = await open();

    const choices = app
      .findAll('main [role="group"]')
      .map((group) => group.findAll('button').map((part) => part.text()));
    expect(choices).toEqual([
      ['Any', 'Under 25 km', '25–40 km', 'Over 40 km'],
      ['Any', 'Over 50 m', 'Over 200 m'],
    ]);
    expect(pressed()).toEqual(['Any', 'Any']);
    expect(count()).toBe('3 rides');
  });

  it('lists only the matching rides at once, and announces their number', async () => {
    const { app, filter, press, pressed, count, distances } = await open();

    await press(filter('Climbing', 'Over 50 m'));

    expect(pressed()).toEqual(['Any', 'Over 50 m']);
    expect(distances()).toEqual(['30.0 km']);
    expect(count()).toBe('1 ride');
    expect(app.get('main').text()).toContain('3 rides since November.');
  });

  it('keeps the sort order', async () => {
    const { heading, filter, press, distances } = await open();

    await press(heading('distance'));
    await press(filter('Distance', 'Under 25 km'));
    await press(filter('Distance', 'Any'));

    expect(distances()).toEqual(['60.0 km', '30.0 km', '20.0 km']);
  });

  it('is not shown when Velora has no rides', async () => {
    const { app } = await open([]);

    expect(app.find('main [role="group"]').exists()).toBe(false);
    expect(app.find('main span[role="status"]').exists()).toBe(false);
  });
});

describe('no ride matches (AC-9)', () => {
  async function nothingMatching() {
    const opened = await open();
    await opened.press(opened.heading('distance'));
    await opened.press(opened.filter('Distance', 'Under 25 km'));
    await opened.press(opened.filter('Climbing', 'Over 200 m'));
    return opened;
  }

  it('says so under the headings, with "0 rides"', async () => {
    const { app, count, distances } = await nothingMatching();

    expect(app.get('main h2').text()).toBe('No rides match these filters.');
    expect(app.get('main').text()).toContain('Try a wider distance or less climbing.');
    expect(app.findAll('thead th')).toHaveLength(8);
    expect(distances()).toEqual([]);
    expect(count()).toBe('0 rides');
  });

  it('sets both filters to Any on "Clear filters", keeping the sort', async () => {
    const { app, button, press, pressed, marked, distances } = await nothingMatching();

    await press(button('main', 'Clear filters'));

    expect(pressed()).toEqual(['Any', 'Any']);
    expect(marked()).toEqual([['Distance↓', 'descending']]);
    expect(distances()).toEqual(['60.0 km', '30.0 km', '20.0 km']);
    expect(app.find('main h2').exists()).toBe(false);
  });

  it('moves focus to the Distance "Any" button', async () => {
    const { button, filter, press } = await nothingMatching();

    await press(button('main', 'Clear filters'));

    expect(document.activeElement).toBe(filter('Distance', 'Any').element);
  });
});
