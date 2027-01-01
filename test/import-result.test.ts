import { describe, expect, it } from 'vitest';
import { importResult, importView, progressOf, runOf } from '../src/logic/import-result';
import { anImport } from './an-import';

const NOW = new Date('2026-11-22T12:00:00Z');
const ride = (startedAt: string, distanceKm = 20) => ({ startedAt, distanceKm });
const resultOf = (changes: Parameters<typeof anImport>[0]) =>
  importResult(anImport({ status: 'finished', ...changes }), NOW, 'UTC');
const stoppedAfter = (addedCount: number) => resultOf({ status: 'stopped', addedCount });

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

    expect(importView({ stage: 'ended', report })).toBe('result');
  });

  it('is the result of a finished import that added nothing, too (AC-4)', () => {
    const report = anImport({ status: 'finished', addedCount: 0 });

    expect(importView({ stage: 'ended', report })).toBe('result');
  });

  it('is loading while Velora has not yet said what there is', () => {
    expect(importView({ stage: 'loading' })).toBe('loading');
  });

  it('is the stopped result of a stopped import, also with nothing added', () => {
    const report = anImport({ status: 'stopped', addedCount: 0 });

    expect(importView({ stage: 'ended', report })).toBe('result');
  });
});

describe('what Velora’s answer means', () => {
  it('is the drop area when there is no import to show', () => {
    expect(runOf(null)).toEqual({ stage: 'idle' });
  });

  it.each(['looking', 'running'] as const)('is under way while %s', (status) => {
    const report = anImport({ status });

    expect(runOf(report)).toEqual({ stage: 'running', report });
  });

  it.each(['finished', 'stopped'] as const)('has ended when %s', (status) => {
    const report = anImport({ status });

    expect(runOf(report)).toEqual({ stage: 'ended', report });
  });
});

describe('a stopped import', () => {
  it.each([
    [4, '4 rides were added before it stopped. Drop the same files again to add the rest.'],
    [1, '1 ride was added before it stopped. Drop the same files again to add the rest.'],
    [0, 'No rides were added. Drop the same files again to add them.'],
  ])('says so, with %i rides added', (addedCount, sentence) => {
    const result = stoppedAfter(addedCount);

    expect(result.heading).toBe('Import stopped.');
    expect(result.sentence).toBe(sentence);
  });

  it('names the rides added, shortened like any result', () => {
    const newestAdded = Array.from({ length: 5 }, () => ride('2026-11-21T07:00:00Z'));

    const { added } = resultOf({ status: 'stopped', addedCount: 6, newestAdded });

    expect(added?.count).toBe(6);
    expect(added?.rideNames).toHaveLength(5);
    expect(added?.moreRides).toBe('and 1 more ride');
  });

  it('has no Added row when nothing was added', () => {
    expect(stoppedAfter(0).added).toBeUndefined();
  });
});

describe('the result of a finished import', () => {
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

    expect(result.added?.rideNames).toEqual(['Sat 21 Nov, 22.4 km', 'Wed 2 Sep, 18.0 km']);
  });

  it('adds the year to a ride from another year', () => {
    const result = resultOf({ addedCount: 1, newestAdded: [ride('2025-11-22T07:00:00Z', 22.4)] });

    expect(result.added?.rideNames).toEqual(['Sat 22 Nov 2025, 22.4 km']);
  });

  it('takes the date and the year from this computer’s time zone', () => {
    const report = anImport({ addedCount: 1, newestAdded: [ride('2025-12-31T20:00:00Z')] });

    expect(importResult(report, NOW, 'Asia/Jakarta').added?.rideNames).toEqual([
      'Thu 1 Jan, 20.0 km',
    ]);
    expect(importResult(report, NOW, 'UTC').added?.rideNames).toEqual(['Wed 31 Dec 2025, 20.0 km']);
  });

  it('says nothing about more rides when all are named', () => {
    const newestAdded = Array.from({ length: 5 }, () => ride('2026-11-21T07:00:00Z'));

    expect(resultOf({ addedCount: 5, newestAdded }).added?.moreRides).toBeUndefined();
  });

  it.each([
    [6, 'and 1 more ride'],
    [13, 'and 8 more rides'],
  ])('says how many of %i rides are not named', (addedCount, text) => {
    const newestAdded = Array.from({ length: 5 }, () => ride('2026-11-21T07:00:00Z'));

    expect(resultOf({ addedCount, newestAdded }).added?.moreRides).toBe(text);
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
