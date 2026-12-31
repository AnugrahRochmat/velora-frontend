/** The import as Velora tells it: for one that this tab is not sending. */
import type { ShallowRef } from 'vue';
import { getCurrentImport, getImport } from '../api/imports';
import { ASK_AGAIN_MS } from '../config';
import { isUnderWay, runOf, type ImportReport, type ImportRun } from '../logic/import-result';

const pause = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

/** The same import, or what took its place when Velora no longer knows it. */
const askAfter = async ({ id }: ImportReport) => (await getImport(id)) ?? getCurrentImport();

interface Following {
  run: ShallowRef<ImportRun>;
  /** Becomes false once something else is to be shown. */
  isWanted: () => boolean;
}

/** Asks every second for as long as the import runs. A failed ask is tried again. */
async function follow({ run, isWanted }: Following, report: ImportReport | null) {
  while (report && isUnderWay(report)) {
    await pause(ASK_AGAIN_MS);
    if (!isWanted()) return;
    try {
      const answer = await askAfter(report);
      if (!isWanted()) return;
      report = answer;
      run.value = runOf(report);
    } catch (error) {
      console.error(error);
    }
  }
}

export function createFollowedImport(
  run: ShallowRef<ImportRun>,
  checkRunning: () => Promise<boolean>,
) {
  /** Which asking still counts. */
  let latest = 0;

  function stop() {
    latest += 1;
  }

  function startOver(): Following {
    const own = (latest += 1);
    return { run, isWanted: () => own === latest };
  }

  async function askCurrent(meanwhile: ImportRun) {
    const following = startOver();
    run.value = meanwhile;
    try {
      const report = await getCurrentImport();
      if (!following.isWanted()) return;
      run.value = runOf(report);
      await follow(following, report);
    } catch (error) {
      console.error(error);
      if ((await checkRunning()) && following.isWanted()) run.value = { stage: 'failed' };
    }
  }

  return {
    stop,
    /** On opening the panel: progress, a result not yet seen, or the drop area (AC-4). */
    load: () => void askCurrent({ stage: 'loading' }),
    /** Carries on showing from the last report, or asks what is running when there is none. */
    takeOver(last: ImportReport | undefined) {
      if (!last) {
        void askCurrent({ stage: 'running' });
        return;
      }
      run.value = { stage: 'running', report: last };
      void follow(startOver(), last);
    },
  };
}
