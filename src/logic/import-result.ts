/** What the Import rides panel shows for an import, and in which words. */
import type { ImportReport } from '../contract';
import { rideName } from './ride-name';

export type { ImportReport };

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

/** A finished import that added nothing has no result of its own yet (VEL-STO-7). */
export const hasResult = ({ status, addedCount }: ImportReport) =>
  status === 'stopped' || addedCount > 0;

export function importView(run: ImportRun): ImportView {
  if (run.stage === 'loading') return 'loading';
  if (run.stage === 'running') return 'progress';
  return run.stage === 'ended' && hasResult(run.report) ? 'result' : 'drop';
}

const counted = (count: number, one: string, many: string) =>
  `${String(count)} ${count === 1 ? one : many}`;

function stoppedSentence(addedCount: number): string {
  if (addedCount === 0) return 'No rides were added. Drop the same files again to add them.';
  const rides = counted(addedCount, 'ride was', 'rides were');
  return `${rides} added before it stopped. Drop the same files again to add the rest.`;
}

function words({ status, addedCount, ridesInVelora }: ImportReport) {
  if (status === 'stopped') {
    return { heading: 'Import stopped.', sentence: stoppedSentence(addedCount) };
  }
  return {
    heading: counted(addedCount, 'new ride is in.', 'new rides are in.'),
    sentence: `That brings you to ${counted(ridesInVelora, 'ride', 'rides')}.`,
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

export function importResult(report: ImportReport, now: Date, timeZone?: string) {
  return { ...words(report), added: addedRow(report, now, timeZone) };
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
