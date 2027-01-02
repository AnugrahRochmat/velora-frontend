/** This tab's import: sends what was picked, one file at a time. */
import { readonly, ref, type ShallowRef } from 'vue';
import { holdConnection, startImport, stopImport } from '../api/imports';
import { RefusedRequest } from '../api/refused-request';
import { runOf, type ImportReport, type ImportRun } from '../logic/import-result';
import type { PickedFiles } from './dropped-files';
import { sendFiles } from './send-files';

/** Velora no longer takes files: the import has ended or is gone, or another one is running. */
const isRefused = (error: unknown) =>
  error instanceof RefusedRequest && (error.status === 404 || error.status === 409);

export interface SendingNeeds {
  /** Where the import is written as it goes. */
  run: ShallowRef<ImportRun>;
  checkRunning: () => Promise<boolean>;
  /**
   * Shows an import that this tab is not, or no longer, sending. Without a last report, another
   * tab's import kept what was picked here out.
   */
  showFromVelora: (last: ImportReport | undefined) => void;
}

/** An import that can't be carried on is stopped, so that it doesn't stay running. */
async function stopped({ id }: ImportReport): Promise<ImportReport | undefined> {
  try {
    return await stopImport(id);
  } catch (error) {
    console.error(error);
    return undefined;
  }
}

/** After a failure: says so, or hands the import over to be shown as Velora tells it. */
function brokenOff(needs: SendingNeeds, error: unknown, last: ImportReport | undefined) {
  // Once started, or when another one is running, Velora knows what there is to show.
  if (last || isRefused(error)) needs.showFromVelora(last);
  else needs.run.value = { stage: 'failed' };
}

interface Failure {
  error: unknown;
  last: ImportReport | undefined;
  /** False once this tab has let the import go. */
  isWanted: () => boolean;
  /** Ends this tab's sending. */
  release: () => void;
}

async function recover(needs: SendingNeeds, { error, last, isWanted, release }: Failure) {
  // A refusal is how this tab learns of "Stop import" elsewhere: nothing went wrong.
  if (!isRefused(error)) console.error(error);
  // With Velora stopped, the not-running screen says what happened.
  if (!(await needs.checkRunning()) || !isWanted()) return;
  const ended = last && !isRefused(error) ? await stopped(last) : undefined;
  if (!isWanted()) return;
  release();
  if (ended) needs.run.value = runOf(ended);
  else brokenOff(needs, error, last);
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
      // From here on there is an import to stop.
      needs.run.value = { stage: 'running', report };
      closeConnection = holdConnection(report.id);
      for await (report of sendFiles(report.id, picked)) {
        if (own !== latest) return;
        needs.run.value = { stage: 'running', report };
      }
      needs.run.value = { stage: 'ended', report };
      release();
    } catch (error) {
      const isWanted = () => own === latest;
      await recover(needs, { error, last: report, isWanted, release });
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
