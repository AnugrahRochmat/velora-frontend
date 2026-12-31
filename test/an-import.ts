import type { ImportReport } from '../src/logic/import-result';

/** An import as Velora reports it, with invented values. */
export function anImport(changes: Partial<ImportReport> = {}): ImportReport {
  return {
    id: 'made-up-id',
    status: 'running',
    totalFiles: 1,
    folderCount: 0,
    filesRead: 0,
    currentFileName: null,
    addedCount: 0,
    newestAdded: [],
    skipped: { duplicates: 0, tooShort: 0 },
    failed: [],
    ridesInVelora: 0,
    ...changes,
  };
}
