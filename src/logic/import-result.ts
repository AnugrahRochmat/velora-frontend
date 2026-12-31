/** What the Import rides panel shows for an import, and in which words. */
import type { ImportReport } from '../contract';
import { rideName } from './ride-name';

export type { ImportReport };

/** Where this tab's import is. */
export type ImportRun =
  | { stage: 'idle' }
  /** No report until Velora has answered. */
  | { stage: 'running'; report?: ImportReport }
  | { stage: 'ended'; report: ImportReport }
  | { stage: 'failed' };

export type ImportView = 'drop' | 'progress' | 'added';

export function importView(run: ImportRun): ImportView {
  if (run.stage === 'running') return 'progress';
  // An import that added nothing has no result of its own yet (VEL-STO-7).
  return run.stage === 'ended' && run.report.addedCount > 0 ? 'added' : 'drop';
}

const counted = (count: number, one: string, many: string) =>
  `${String(count)} ${count === 1 ? one : many}`;

export function addedResult(report: ImportReport, now: Date, timeZone?: string) {
  const { addedCount, newestAdded, ridesInVelora } = report;
  const unnamed = addedCount - newestAdded.length;
  return {
    heading: counted(addedCount, 'new ride is in.', 'new rides are in.'),
    sentence: `That brings you to ${counted(ridesInVelora, 'ride', 'rides')}.`,
    addedCount,
    rideNames: newestAdded.map((ride) => rideName(ride, now, timeZone)),
    moreRides: unnamed > 0 ? `and ${counted(unnamed, 'more ride', 'more rides')}` : undefined,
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
