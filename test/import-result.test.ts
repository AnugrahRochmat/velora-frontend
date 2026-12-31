import { describe, expect, it } from 'vitest';
import { addedResult, importView, progressOf } from '../src/logic/import-result';
import { anImport } from './an-import';

const NOW = new Date('2026-11-22T12:00:00Z');
const ride = (startedAt: string, distanceKm = 20) => ({ startedAt, distanceKm });
const resultOf = (changes: Parameters<typeof anImport>[0]) =>
  addedResult(anImport({ status: 'finished', ...changes }), NOW, 'UTC');

describe('what the panel shows', () => {
  it('is the drop area before anything is imported', () => {
    expect(importView({ stage: 'idle' })).toBe('drop');
  });

  it('is the progress while files are sent, also before Velora has answered', () => {
    expect(importView({ stage: 'running' })).toBe('progress');
    expect(importView({ stage: 'running', report: anImport({ addedCount: 2 }) })).toBe('progress');
  });

  it('is the added result once an import with added rides has ended', () => {
    const report = anImport({ status: 'finished', addedCount: 1 });

    expect(importView({ stage: 'ended', report })).toBe('added');
  });

  it('is the drop area again after an import that added nothing', () => {
    const report = anImport({ status: 'finished', addedCount: 0 });

    expect(importView({ stage: 'ended', report })).toBe('drop');
  });
});

describe('the added result', () => {
  it('counts the new rides and the total in Velora', () => {
    const result = resultOf({ addedCount: 2, ridesInVelora: 40 });

    expect(result.heading).toBe('2 new rides are in.');
    expect(result.sentence).toBe('That brings you to 40 rides.');
  });

  it('uses the singular for one ride', () => {
    const result = resultOf({ addedCount: 1, ridesInVelora: 1 });

    expect(result.heading).toBe('1 new ride is in.');
    expect(result.sentence).toBe('That brings you to 1 ride.');
  });

  it('names each ride by day, date and distance with one decimal', () => {
    const newestAdded = [ride('2026-11-21T07:00:00Z', 22.4), ride('2026-09-02T07:00:00Z', 18)];

    const result = resultOf({ addedCount: 2, newestAdded });

    expect(result.rideNames).toEqual(['Sat 21 Nov, 22.4 km', 'Wed 2 Sep, 18.0 km']);
  });

  it('adds the year to a ride from another year', () => {
    const result = resultOf({ addedCount: 1, newestAdded: [ride('2025-11-22T07:00:00Z', 22.4)] });

    expect(result.rideNames).toEqual(['Sat 22 Nov 2025, 22.4 km']);
  });

  it('takes the date and the year from this computer’s time zone', () => {
    const report = anImport({ addedCount: 1, newestAdded: [ride('2025-12-31T20:00:00Z')] });

    expect(addedResult(report, NOW, 'Asia/Jakarta').rideNames).toEqual(['Thu 1 Jan, 20.0 km']);
    expect(addedResult(report, NOW, 'UTC').rideNames).toEqual(['Wed 31 Dec 2025, 20.0 km']);
  });

  it('says nothing about more rides when all are named', () => {
    const newestAdded = Array.from({ length: 5 }, () => ride('2026-11-21T07:00:00Z'));

    expect(resultOf({ addedCount: 5, newestAdded }).moreRides).toBeUndefined();
  });

  it.each([
    [6, 'and 1 more ride'],
    [13, 'and 8 more rides'],
  ])('says how many of %i rides are not named', (addedCount, text) => {
    const newestAdded = Array.from({ length: 5 }, () => ride('2026-11-21T07:00:00Z'));

    expect(resultOf({ addedCount, newestAdded }).moreRides).toBe(text);
  });
});

describe('progress', () => {
  it('is looking for files before Velora knows how many there are', () => {
    expect(progressOf(undefined)).toEqual({ heading: 'Looking for .fit files' });
    expect(progressOf(anImport({ status: 'looking', totalFiles: null }))).toEqual({
      heading: 'Looking for .fit files',
    });
  });

  it('numbers the file being read and fills the bar with the files finished', () => {
    const report = anImport({ totalFiles: 13, filesRead: 7, currentFileName: 'example-08.fit' });

    expect(progressOf(report)).toEqual({
      heading: 'Reading 8 of 13 files',
      bar: { valueText: '8 of 13 files', filesRead: 7, totalFiles: 13 },
      fileName: 'example-08.fit',
    });
  });

  it('uses the singular for one file', () => {
    const report = anImport({ totalFiles: 1, filesRead: 0, currentFileName: 'a.fit' });

    expect(progressOf(report).heading).toBe('Reading 1 of 1 file');
  });
});
