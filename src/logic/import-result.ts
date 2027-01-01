/** What the Import rides panel shows for an import, and in which words. */
import type { ImportReport } from '../contract';
import { failureReason } from './failure-reasons';
import { rideName } from './ride-name';

export type { FailureReason, ImportReport } from '../contract';

/** What is known of the import the panel is about. */
export type ImportRun =
  | { stage: 'idle' }
  /** Velora has not yet said what there is to show. */
  | { stage: 'loading' }
  /** No report until Velora has answered. */
  | { stage: 'running'; report?: ImportReport }
  | { stage: 'ended'; report: ImportReport }
  /** It could not be started, or Velora could not say what there is. */
  | { stage: 'failed' };

export type ImportView = 'drop' | 'loading' | 'progress' | 'result';

export const isUnderWay = ({ status }: ImportReport) =>
  status === 'looking' || status === 'running';

export function runOf(report: ImportReport | null): ImportRun {
  if (!report) return { stage: 'idle' };
  return { stage: isUnderWay(report) ? 'running' : 'ended', report };
}

export function importView(run: ImportRun): ImportView {
  if (run.stage === 'loading') return 'loading';
  if (run.stage === 'running') return 'progress';
  return run.stage === 'ended' ? 'result' : 'drop';
}

const counted = (count: number, one: string, many: string) =>
  `${String(count)} ${count === 1 ? one : many}`;

/** Which two buttons a result offers. */
export type Choices = 'seeRides' | 'chooseAgain' | 'importMore';

interface Words {
  heading: string;
  sentence: string;
  choices: Choices;
}

function stoppedWords({ addedCount }: ImportReport): Words {
  const heading = 'Import stopped.';
  if (addedCount === 0) {
    const sentence = 'No rides were added. Drop the same files again to add them.';
    return { heading, sentence, choices: 'importMore' };
  }
  const rides = counted(addedCount, 'ride was', 'rides were');
  const sentence = `${rides} added before it stopped. Drop the same files again to add the rest.`;
  return { heading, sentence, choices: 'seeRides' };
}

function noFilesWords({ folderCount }: ImportReport): Words {
  const where = (folderCount ?? 0) > 1 ? 'those folders' : 'that folder';
  return {
    heading: 'No .fit files found.',
    sentence: `There are no .fit files in ${where}, so nothing changed. They’re in the activities folder on your iGPSport.`,
    choices: 'chooseAgain',
  };
}

function failedWords({ addedCount, failed }: ImportReport): Words {
  const added = addedCount ? counted(addedCount, 'ride', 'rides') : 'No rides';
  const files = counted(failed.length, 'file', 'files');
  return {
    heading: `${added} added. ${files} didn’t work.`,
    sentence: addedCount ? 'Everything else went in as usual.' : 'Nothing changed.',
    choices: 'chooseAgain',
  };
}

function nothingNewSentence({ duplicates, tooShort }: ImportReport['skipped']): string {
  if (duplicates && tooShort) {
    return 'Every file was either already in Velora or too short to be a ride, so nothing changed.';
  }
  const count = duplicates + tooShort;
  const files = count === 1 ? 'This file is' : `All ${String(count)} files are`;
  const why = tooShort ? 'too short to be a ride' : 'already in Velora';
  return `${files} ${why}, so nothing changed.`;
}

function addedWords({ addedCount, ridesInVelora }: ImportReport): Words {
  return {
    heading: counted(addedCount, 'new ride is in.', 'new rides are in.'),
    sentence: `That brings you to ${counted(ridesInVelora, 'ride', 'rides')}.`,
    choices: 'seeRides',
  };
}

/** The first line that applies, in the design's order. */
function words(report: ImportReport): Words {
  if (report.status === 'stopped') return stoppedWords(report);
  if (report.totalFiles === 0) return noFilesWords(report);
  if (report.failed.length) return failedWords(report);
  if (report.addedCount) return addedWords(report);
  return {
    heading: 'Nothing new this time.',
    sentence: nothingNewSentence(report.skipped),
    choices: 'importMore',
  };
}

/** The Added row; there is none when no ride was added. */
function addedRow({ addedCount, newestAdded }: ImportReport, now: Date, timeZone?: string) {
  if (addedCount === 0) return undefined;
  const unnamed = addedCount - newestAdded.length;
  return {
    count: addedCount,
    rideNames: newestAdded.map((ride) => rideName(ride, now, timeZone)),
    moreRides: unnamed > 0 ? `and ${counted(unnamed, 'more ride', 'more rides')}` : undefined,
  };
}

function skippedRow({ skipped: { duplicates, tooShort } }: ImportReport) {
  const count = duplicates + tooShort;
  if (count === 0) return undefined;
  if (duplicates && tooShort) {
    const notes = [
      `${String(duplicates)} already in Velora`,
      `${String(tooShort)} too short to be a ride`,
    ];
    return { count, notes };
  }
  return { count, notes: [tooShort ? 'Too short to be a ride' : 'Already in Velora'] };
}

function failedRow({ failed }: ImportReport) {
  if (failed.length === 0) return undefined;
  const files = failed.map(({ name, reason }) => ({ name, reason: failureReason(reason) }));
  return { count: failed.length, files };
}

/** Only a stopped import leaves files unread; none are counted while it was still looking. */
function notRead({ status, totalFiles, filesRead }: ImportReport): string | undefined {
  const count = (totalFiles ?? 0) - filesRead;
  if (status !== 'stopped' || count <= 0) return undefined;
  return `${counted(count, 'file wasn’t', 'files weren’t')} read.`;
}

export function importResult(report: ImportReport, now: Date, timeZone?: string) {
  return {
    ...words(report),
    added: addedRow(report, now, timeZone),
    skipped: skippedRow(report),
    failed: failedRow(report),
    notRead: notRead(report),
  };
}

export interface Progress {
  heading: string;
  /** Left out while the files are still being listed. */
  bar?: { valueText: string; filesRead: number; totalFiles: number };
  fileName?: string;
}

export function progressOf(report: ImportReport | undefined): Progress {
  const totalFiles = report?.totalFiles;
  if (!report || !totalFiles) return { heading: 'Looking for .fit files' };
  const { filesRead, currentFileName } = report;
  // The file being read now is the one after those finished.
  const number = Math.min(filesRead + 1, totalFiles);
  const valueText = `${String(number)} of ${counted(totalFiles, 'file', 'files')}`;
  return {
    heading: `Reading ${valueText}`,
    bar: { valueText, filesRead, totalFiles },
    fileName: currentFileName ?? undefined,
  };
}
