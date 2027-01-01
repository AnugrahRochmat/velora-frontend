import { describe, expect, it } from 'vitest';
import { failureReason } from '../src/logic/failure-reasons';
import { importResult } from '../src/logic/import-result';
import { anImport } from './an-import';

const resultOf = (changes: Parameters<typeof anImport>[0]) =>
  importResult(anImport({ status: 'finished', totalFiles: 1, ...changes }), new Date(), 'UTC');
const failedFiles = (count: number) =>
  Array.from({ length: count }, () => ({ name: 'a.fit', reason: 'cut_short' as const }));
const skipped = (duplicates: number, tooShort = 0) => ({ duplicates, tooShort });

describe('no .fit files found', () => {
  it.each([
    [1, 'that folder'],
    [2, 'those folders'],
  ])('says so for %i dropped folders', (folderCount, where) => {
    const result = resultOf({ totalFiles: 0, folderCount });

    expect(result.heading).toBe('No .fit files found.');
    expect(result.sentence).toBe(
      `There are no .fit files in ${where}, so nothing changed. They’re in the activities folder on your iGPSport.`,
    );
    expect(result.choices).toBe('chooseAgain');
  });
});

describe('files that didn’t work (AC-8)', () => {
  it.each([
    [9, 2, '9 rides added. 2 files didn’t work.'],
    [1, 1, '1 ride added. 1 file didn’t work.'],
  ])('is said beside %i added rides', (addedCount, failed, heading) => {
    const result = resultOf({ addedCount, failed: failedFiles(failed) });

    expect(result.heading).toBe(heading);
    expect(result.sentence).toBe('Everything else went in as usual.');
    expect(result.choices).toBe('chooseAgain');
  });

  it.each([
    [3, 'No rides added. 3 files didn’t work.'],
    [1, 'No rides added. 1 file didn’t work.'],
  ])('is said when none of %i files went in', (failed, heading) => {
    const result = resultOf({ failed: failedFiles(failed) });

    expect(result.heading).toBe(heading);
    expect(result.sentence).toBe('Nothing changed.');
    expect(result.choices).toBe('chooseAgain');
  });

  it('lists every file with its reason', () => {
    const result = resultOf({ failed: [{ name: 'old/a.gpx', reason: 'not_fit' }] });

    expect(result.failed).toEqual({
      count: 1,
      files: [
        { name: 'old/a.gpx', reason: 'This isn’t a .fit file. Velora only reads .fit files.' },
      ],
    });
  });

  it.each([
    ['not_fit', 'This isn’t a .fit file. Velora only reads .fit files.'],
    [
      'cut_short',
      'The file is cut short, probably because the computer was unplugged while copying. Copy it again and retry.',
    ],
    ['unreadable', 'Velora can’t read this file. It may be damaged. Copy it again and retry.'],
    ['no_ride', 'This file has no ride in it.'],
    ['not_a_ride', 'This isn’t a bike ride. Velora only keeps rides.'],
    ['unreachable', 'Velora couldn’t reach this file. Plug the computer back in and retry.'],
    ['not_saved', 'Velora couldn’t save this ride. Check that the disk has space and retry.'],
  ] as const)('words %s as the Requirement does', (reason, words) => {
    expect(failureReason(reason)).toBe(words);
  });
});

describe('nothing new (AC-7, AC-15)', () => {
  it.each([
    [skipped(11), 'All 11 files are already in Velora, so nothing changed.'],
    [skipped(1), 'This file is already in Velora, so nothing changed.'],
    [skipped(0, 3), 'All 3 files are too short to be a ride, so nothing changed.'],
    [skipped(0, 1), 'This file is too short to be a ride, so nothing changed.'],
    [
      skipped(1, 1),
      'Every file was either already in Velora or too short to be a ride, so nothing changed.',
    ],
  ])('says why for %o', (counts, sentence) => {
    const result = resultOf({ skipped: counts });

    expect(result.heading).toBe('Nothing new this time.');
    expect(result.sentence).toBe(sentence);
    expect(result.choices).toBe('importMore');
  });
});

describe('the Skipped row', () => {
  it.each([
    [skipped(2), 2, ['Already in Velora']],
    [skipped(0, 1), 1, ['Too short to be a ride']],
    [skipped(9, 2), 11, ['9 already in Velora', '2 too short to be a ride']],
  ])('notes %o', (counts, count, notes) => {
    expect(resultOf({ addedCount: 1, skipped: counts }).skipped).toEqual({ count, notes });
  });

  it('is left out with nothing skipped, as is Not imported with nothing failed', () => {
    const result = resultOf({ addedCount: 1 });

    expect(result.skipped).toBeUndefined();
    expect(result.failed).toBeUndefined();
  });
});

describe('what a stopped import still shows', () => {
  const stopped = (changes: Parameters<typeof anImport>[0]) =>
    resultOf({ status: 'stopped', ...changes });

  it('has the Skipped and Not imported rows, and how many files weren’t read', () => {
    const result = stopped({
      totalFiles: 10,
      filesRead: 3,
      skipped: skipped(2),
      failed: failedFiles(1),
    });

    expect(result.heading).toBe('Import stopped.');
    expect(result.skipped?.count).toBe(2);
    expect(result.failed?.count).toBe(1);
    expect(result.notRead).toBe('7 files weren’t read.');
  });

  it('uses the singular for one file not read', () => {
    expect(stopped({ totalFiles: 2, filesRead: 1 }).notRead).toBe('1 file wasn’t read.');
  });

  it('says nothing about unread files while still looking for them', () => {
    expect(stopped({ totalFiles: null }).notRead).toBeUndefined();
  });

  it('offers the rides when some were added, else to import more', () => {
    expect(stopped({ addedCount: 1 }).choices).toBe('seeRides');
    expect(stopped({}).choices).toBe('importMore');
  });
});
