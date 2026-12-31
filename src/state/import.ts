/** This tab's import: sends what was picked, one file at a time. */
import { shallowRef } from 'vue';
import { reportFoundFiles, sendFile, startImport } from '../api/imports';
import type { ImportReport, ImportRun } from '../logic/import-result';
import { readBytes, type PickedFiles } from './dropped-files';

/** Every report of one import, from its start to its end. */
async function* send({ files, folderCount }: PickedFiles): AsyncGenerator<ImportReport> {
  const { id } = await startImport();
  const found = { totalFiles: files.length, folderCount, firstName: files[0]?.name };
  yield await reportFoundFiles(id, found);
  for (const [index, file] of files.entries()) {
    const names = { name: file.name, nextName: files[index + 1]?.name };
    yield await sendFile(id, names, await readBytes(file));
  }
}

/** How a broken-off import ends: with the rides that did go in, if there are any. */
const brokenOff = (report: ImportReport | undefined): ImportRun =>
  report && report.addedCount > 0 ? { stage: 'ended', report } : { stage: 'failed' };

export function createImport(checkRunning: () => Promise<boolean>) {
  const run = shallowRef<ImportRun>({ stage: 'idle' });
  /** Which import still counts. A forgotten one stops sending. */
  let latest = 0;

  function forget() {
    latest += 1;
    run.value = { stage: 'idle' };
  }

  async function begin(picked: PickedFiles) {
    if (run.value.stage === 'running') return;
    const own = (latest += 1);
    let report: ImportReport | undefined;
    run.value = { stage: 'running' };
    try {
      for await (report of send(picked)) {
        if (own !== latest) return;
        run.value = { stage: 'running', report };
      }
      if (report) run.value = { stage: 'ended', report };
    } catch (error) {
      console.error(error);
      // With Velora stopped, the not-running screen says what happened.
      if ((await checkRunning()) && own === latest) run.value = brokenOff(report);
    }
  }

  return { run, begin, forget };
}
