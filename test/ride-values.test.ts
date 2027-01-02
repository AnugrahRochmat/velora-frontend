import { describe, expect, it } from 'vitest';
import { distanceText, rideDate, ridingTime, timeOfDay } from '../src/logic/ride-values';

const NOW = new Date('2026-11-22T12:00:00Z');

describe('a distance', () => {
  it.each([
    [22.5, '22.5 km'],
    [25, '25.0 km'],
    [0, '0.0 km'],
    [1850, '1850.0 km'],
  ])('of %s is written "%s"', (distanceKm, written) => {
    expect(distanceText(distanceKm)).toBe(written);
  });
});

describe('riding time', () => {
  it.each([
    [0, '0:00'],
    [5, '0:05'],
    [2998, '49:58'],
    [3599, '59:59'],
    [3600, '1:00:00'],
    [5900, '1:38:20'],
    [36_061, '10:01:01'],
  ])('of %s seconds is written "%s"', (seconds, written) => {
    expect(ridingTime(seconds)).toBe(written);
  });
});

describe('a ride’s date', () => {
  it('has no year when it is from the current one', () => {
    expect(rideDate('2026-11-21T08:00:00Z', NOW, 'UTC')).toBe('Sat 21 Nov');
  });

  it('shows the year when it is from an earlier one', () => {
    expect(rideDate('2025-11-22T08:00:00Z', NOW, 'UTC')).toBe('Sat 22 Nov 2025');
  });

  it('shows the year when it is from a later one', () => {
    expect(rideDate('2027-01-02T08:00:00Z', NOW, 'UTC')).toBe('Sat 2 Jan 2027');
  });

  it('is the date in the computer’s time zone', () => {
    expect(rideDate('2026-11-20T22:48:00Z', NOW, 'Asia/Jakarta')).toBe('Sat 21 Nov');
  });

  it('writes September as "Sep"', () => {
    expect(rideDate('2026-09-01T08:00:00Z', NOW, 'UTC')).toBe('Tue 1 Sep');
  });
});

describe('the time of day, by start time', () => {
  it.each([
    ['00:00', 'Night'],
    ['04:59', 'Night'],
    ['05:00', 'Morning'],
    ['11:59', 'Morning'],
    ['12:00', 'Afternoon'],
    ['15:59', 'Afternoon'],
    ['16:00', 'Late afternoon'],
    ['18:59', 'Late afternoon'],
    ['19:00', 'Evening'],
    ['21:59', 'Evening'],
    ['22:00', 'Night'],
    ['23:59', 'Night'],
  ])('%s is %s', (time, name) => {
    expect(timeOfDay(`2026-11-21T${time}:00Z`, 'UTC')).toBe(name);
  });

  it('follows the computer’s time zone', () => {
    expect(timeOfDay('2026-11-20T22:48:00Z', 'Asia/Jakarta')).toBe('Morning');
  });
});
