/** Whether the Import rides panel is open, and what it shows. */
import { computed, readonly, ref, type InjectionKey } from 'vue';
import { importView } from '../logic/import-result';
import { createImport } from './import';

export type ImportPanel = ReturnType<typeof createImportPanel>;

export const IMPORT_PANEL: InjectionKey<ImportPanel> = Symbol('import panel');

/** Made once in the app frame, so that an import carries on while the panel is closed. */
export function createImportPanel(checkRunning: () => Promise<boolean>) {
  const { run, begin, forget } = createImport(checkRunning);
  const isOpen = ref(false);

  function open() {
    isOpen.value = true;
  }

  /** A result or a notice that was on screen is done with. An import carries on. */
  function close() {
    if (isOpen.value && run.value.stage !== 'running') forget();
    isOpen.value = false;
  }

  return {
    isOpen: readonly(isOpen),
    run,
    view: computed(() => importView(run.value)),
    open,
    close,
    begin,
    /** "Import more": back to the drop area. */
    importMore: forget,
    /** Velora has stopped: the panel closes and nothing of the import is kept. */
    clear() {
      forget();
      isOpen.value = false;
    },
  };
}
