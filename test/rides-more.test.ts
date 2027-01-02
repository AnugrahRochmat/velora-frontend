import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('more rows (AC-6)', () => {
  it('starts at 12 and adds 12, keeping focus on the button', async () => {
    const { rows, press, moreButton } = await openRides();
    expect(rows()).toBe(12);

    await press('Show older rides');

    expect(rows()).toBe(24);
    expect(document.activeElement).toBe(moreButton()?.element);
  });

  it('has no button when all matching rides are shown', async () => {
    const { rows, moreButton } = await openRides(rides(12));

    expect(rows()).toBe(12);
    expect(moreButton()).toBeUndefined();
  });

  it('says "Show more rides" in any other order than newest first', async () => {
    const { sortBy, moreButton } = await openRides();

    await sortBy('ride');
    expect(moreButton()?.text()).toBe('Show more rides');
    await sortBy('distance');
    expect(moreButton()?.text()).toBe('Show more rides');
    await sortBy('ride');
    expect(moreButton()?.text()).toBe('Show older rides');
  });

  it('announces how many of the matching rides are shown, only after a press', async () => {
    const { press, announced, filter } = await openRides();
    expect(announced()).toBe('');

    await press('Show older rides');
    expect(announced()).toBe('Showing 24 of 30 rides');
    await press('Show older rides');
    expect(announced()).toBe('Showing 30 of 30 rides');

    await filter('Distance', '25–40 km');
    expect(announced()).toBe('');
  });

  it('counts the matching rides, not all of them', async () => {
    const { press, announced, filter } = await openRides(rides(40));

    // 25 km to 40 km: 16 rides.
    await filter('Distance', '25–40 km');
    await press('Show older rides');

    expect(announced()).toBe('Showing 16 of 16 rides');
  });

  it('moves focus to the first date just added when the button goes away', async () => {
    const { press, dates, moreButton } = await openRides();
    await press('Show older rides');

    await press('Show older rides');

    expect(moreButton()).toBeUndefined();
    expect(document.activeElement).toBe(dates()[24]?.element);
  });

  it('shows the next rows in the order in use', async () => {
    const { sortBy, press, distances } = await openRides();
    await sortBy('distance');

    await press('Show more rides');

    expect(distances()[12]).toBe('37.0 km');
  });

  it('keeps the rows asked for through sorting, filters and "Clear filters"', async () => {
    const { rows, press, sortBy, filter } = await openRides(rides(40));
    await press('Show older rides');

    await sortBy('distance');
    expect(rows()).toBe(24);
    await filter('Distance', 'Under 25 km');
    expect(rows()).toBe(5);
    await filter('Distance', 'Over 40 km');
    expect(rows()).toBe(19);
    await filter('Climbing', 'Over 200 m');
    await filter('Distance', 'Any');
    expect(rows()).toBe(24);
    await filter('Distance', 'Under 25 km');
    await filter('Climbing', 'Any');
    expect(rows()).toBe(5);
    await filter('Distance', 'Any');
    expect(rows()).toBe(24);
  });

  it('keeps them through "Clear filters" after nothing matched', async () => {
    const saved = rides(30).map((ride) => ({ ...ride, climbingM: 10 }));
    const { rows, press, filter } = await openRides(saved);
    await press('Show older rides');
    await filter('Climbing', 'Over 50 m');
    expect(rows()).toBe(0);

    await press('Clear filters');

    expect(rows()).toBe(24);
  });
});
