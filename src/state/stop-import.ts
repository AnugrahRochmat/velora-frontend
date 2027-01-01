/** "Stop import", which any tab may press (AC-5). */
import { computed, ref, type ShallowRef } from 'vue';
import { getImport, stopImport } from '../api/imports';
import { isUnderWay, runOf, type ImportReport, type ImportRun } from '../logic/import-result';

interface StoppingNeeds {
  run: ShallowRef<ImportRun>;
  checkRunning: () => Promise<boolean>;
  /** Nothing more is sent or asked about the import. */
  letGo: () => void;
}

const underWayId = (run: ImportRun) => (run.stage === 'running' ? run.report?.id : undefined);

/** The import, if Velora can tell that it has ended. */
async function endedImport(id: string): Promise<ImportReport | undefined> {
  try {
    const report = await getImport(id);
    return report && !isUnderWay(report) ? report : undefined;
  } catch (error) {
    console.error(error);
    return undefined;
  }
}

export function createStop({ run, checkRunning, letGo }: StoppingNeeds) {
  const askedFor = ref<string>();

  /** Only an import that is still on screen is replaced: the panel may have moved on. */
  function showEnded(report: ImportReport) {
    const shown = run.value;
    if (!('report' in shown) || shown.report?.id !== report.id) return;
    letGo();
    run.value = runOf(report);
  }

  /** The import carries on, unless it had ended after all. */
  async function afterFailure(id: string) {
    // With Velora stopped, the not-running screen says what happened.
    if (!(await checkRunning())) return;
    const ended = await endedImport(id);
    if (ended) showEnded(ended);
  }

  async function stop() {
    const id = underWayId(run.value);
    if (!id || askedFor.value === id) return;
    askedFor.value = id;
    try {
      showEnded(await stopImport(id));
    } catch (error) {
      console.error(error);
      await afterFailure(id);
    }
    askedFor.value = undefined;
  }

  const isStopping = computed(
    () => askedFor.value !== undefined && underWayId(run.value) === askedFor.value,
  );

  return { isStopping, stop };
}
