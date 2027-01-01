/** This tab's import: sends what was picked, one file at a time. */
import { readonly, ref, type ShallowRef } from 'vue';
import { holdConnection, RefusedRequest, startImport } from '../api/imports';
import type { ImportReport, ImportRun } from '../logic/import-result';
import type { PickedFiles } from './dropped-files';
import { sendFiles } from './send-files';

const isAlreadyRunning = (error: unknown) =>
  error instanceof RefusedRequest && error.status === 409;

export interface SendingNeeds {
  /** Where the import is written as it goes. */
  run: ShallowRef<ImportRun>;
  checkRunning: () => Promise<boolean>;
  /** Shows an import that this tab is not, or no longer, sending. */
  showFromVelora: (last: ImportReport | undefined) => void;
}

/** After a failure: says so, or hands the import over to be shown as Velora tells it. */
function brokenOff(needs: SendingNeeds, error: unknown, last: ImportReport | undefined) {
  // Once started, or when another one is running, Velora knows what there is to show.
  if (last || isAlreadyRunning(error)) needs.showFromVelora(last);
  else needs.run.value = { stage: 'failed' };
}

export function createImport(needs: SendingNeeds) {
  const isSending = ref(false);
  /** Which import still counts. A forgotten one stops sending. */
  let latest = 0;
  let closeConnection: (() => void) | undefined;

  /** Without the connection, Velora ends an import that is still running (AC-13). */
  function release() {
    closeConnection?.();
    closeConnection = undefined;
    isSending.value = false;
  }

  async function sendAll(own: number, picked: PickedFiles) {
    let report: ImportReport | undefined;
    try {
      report = await startImport();
      if (own !== latest) return;
      closeConnection = holdConnection(report.id);
      for await (report of sendFiles(report.id, picked)) {
        if (own !== latest) return;
        needs.run.value = { stage: 'running', report };
      }
      needs.run.value = { stage: 'ended', report };
      release();
    } catch (error) {
      console.error(error);
      // With Velora stopped, the not-running screen says what happened.
      if (!(await needs.checkRunning()) || own !== latest) return;
      release();
      brokenOff(needs, error, report);
    }
  }

  function forget() {
    latest += 1;
    release();
  }

  async function begin(picked: PickedFiles) {
    if (isSending.value) return;
    isSending.value = true;
    needs.run.value = { stage: 'running' };
    await sendAll((latest += 1), picked);
  }

  return { isSending: readonly(isSending), begin, forget };
}
