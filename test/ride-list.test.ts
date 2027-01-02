import { describe, expect, it } from 'vitest';
import { moreRowsLabel, rideRow, ridesSentence, showingText } from '../src/logic/ride-list';
import { aRide } from './a-ride';

const NOW = new Date('2026-11-22T12:00:00Z');
const row = (changes: Parameters<typeof aRide>[0]) => rideRow(aRide(changes), NOW, 'UTC');
const startedAt = (...dates: string[]) => dates.map((date) => aRide({ startedAt: date }));
const sentence = (...dates: string[]) => ridesSentence(startedAt(...dates), NOW, 'UTC');

describe('a row (AC-2)', () => {
  it('writes each saved value with its unit', () => {
    expect(row({})).toEqual({
      id: 1,
      date: 'Sat 21 Nov',
      timeOfDay: 'Morning',
      linkName: 'Sat 21 Nov, Morning, 42.3 km',
      profile: 'M0 33 L0 30 L80.4 15.5 L80.4 33 Z',
      distance: { number: '42.3', unit: 'km' },
      time: { number: '1:38:20' },
      speed: { number: '25.8', unit: 'km/h' },
      heartRate: { number: '145', unit: 'bpm' },
      cadence: { number: '81', unit: 'rpm' },
      climbing: { number: '310', unit: 'm' },
    });
  });

  it('writes a whole speed with one decimal', () => {
    expect(row({ averageSpeedKmh: 25 }).speed?.number).toBe('25.0');
  });

  it('has no value for what was not recorded (AC-3)', () => {
    const empty = row({
      averageSpeedKmh: null,
      averageHeartRateBpm: null,
      averageCadenceRpm: null,
      climbingM: null,
    });

    expect([empty.speed, empty.heartRate, empty.cadence, empty.climbing]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('keeps a recorded 0', () => {
    expect(row({ climbingM: 0 }).climbing).toEqual({ number: '0', unit: 'm' });
  });
});

describe('the sentence above the list (AC-5)', () => {
  it('counts the rides and names the month of the oldest, which is the last', () => {
    expect(sentence('2026-11-21T08:00:00Z', '2026-06-03T08:00:00Z')).toBe(
      '2 rides since June. Sort by any column, or filter to find one.',
    );
  });

  it('says "1 ride" for one', () => {
    expect(sentence('2026-06-03T08:00:00Z')).toBe(
      '1 ride since June. Sort by any column, or filter to find one.',
    );
  });

  it('names the year of an oldest ride from an earlier one', () => {
    expect(sentence('2026-11-21T08:00:00Z', '2025-06-03T08:00:00Z')).toBe(
      '2 rides since June 2025. Sort by any column, or filter to find one.',
    );
  });
});

describe('the button for more rows and what it announces (AC-6)', () => {
  it.each([
    ['date', 'descending', 'Show older rides'],
    ['date', 'ascending', 'Show more rides'],
    ['distance', 'descending', 'Show more rides'],
  ] as const)('sorted by %s %s it says "%s"', (column, direction, label) => {
    expect(moreRowsLabel({ column, direction })).toBe(label);
  });

  it('counts the shown of the matching rides', () => {
    expect(showingText(24, 30)).toBe('Showing 24 of 30 rides');
  });
});
