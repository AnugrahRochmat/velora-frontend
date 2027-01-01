/** Whether the Import rides panel is open, and what it shows. */
import {
  computed,
  readonly,
  ref,
  shallowReadonly,
  shallowRef,
  watch,
  type InjectionKey,
  type Ref,
  type ShallowRef,
} from 'vue';
import { importView, type ImportReport, type ImportRun } from '../logic/import-result';
import { createFollowedImport } from './followed-import';
import { createImport } from './import';
import { useSeenResult } from './seen-result';
import { createStop } from './stop-import';

export type ImportPanel = ReturnType<typeof createImportPanel>;

export const IMPORT_PANEL: InjectionKey<ImportPanel> = Symbol('import panel');

/** Whether another tab's import kept files out. Told until that import ends or the panel closes. */
function useTurnedAway(run: ShallowRef<ImportRun>) {
  const isTurnedAway = ref(false);
  watch(run, ({ stage }) => {
    if (stage !== 'running') isTurnedAway.value = false;
  });
  return isTurnedAway;
}

/** Where the panel's import comes from, and how it is stopped. */
function createSources(
  run: ShallowRef<ImportRun>,
  isOpen: Ref<boolean>,
  checkRunning: () => Promise<boolean>,
) {
  const followed = createFollowedImport(run, checkRunning);
  const isTurnedAway = useTurnedAway(run);
  // A closed panel asks when it is next opened.
  const showFromVelora = (last: ImportReport | undefined) => {
    if (!isOpen.value) return;
    isTurnedAway.value = !last;
    followed.takeOver(last);
  };
  const sending = createImport({ run, checkRunning, showFromVelora });
  /** Nothing more is sent or asked about the import. */
  const letGo = () => {
    sending.forget();
    followed.stop();
  };
  const stopping = createStop({ run, checkRunning, letGo });
  return { followed, sending, stopping, isTurnedAway };
}

/** Made once in the app frame, so that an import carries on while the panel is closed. */
export function createImportPanel(checkRunning: () => Promise<boolean>) {
  const isOpen = ref(false);
  const run = shallowRef<ImportRun>({ stage: 'idle' });
  const { followed, sending, stopping, isTurnedAway } = createSources(run, isOpen, checkRunning);
  useSeenResult(isOpen, run);

  /** Nothing of the last import is kept, and nothing more is asked. */
  function reset() {
    followed.stop();
    run.value = { stage: 'idle' };
  }

  function open() {
    isOpen.value = true;
    // A start that failed while the panel was closed is told now; closing then forgets it.
    if (!sending.isSending.value && run.value.stage !== 'failed') followed.load();
  }

  /** This tab's import carries on; anything else is asked again on the next open. */
  function close() {
    if (isOpen.value && !sending.isSending.value) reset();
    isOpen.value = false;
  }

  return {
    isOpen: readonly(isOpen),
    isSending: sending.isSending,
    run: shallowReadonly(run),
    view: computed(() => importView(run.value)),
    isTurnedAway: readonly(isTurnedAway),
    isStopping: stopping.isStopping,
    stop: stopping.stop,
    open,
    close,
    begin: sending.begin,
    /** "Import more": back to the drop area. */
    importMore: reset,
    /** Velora has stopped: the panel closes and nothing of the import is kept. */
    clear() {
      sending.forget();
      reset();
      isOpen.value = false;
    },
  };
}
