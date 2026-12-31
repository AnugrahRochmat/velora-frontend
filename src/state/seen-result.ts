/** Tells Velora which result has been on screen, so that it is shown only once (AC-4). */
import { onScopeDispose, watch, type Ref } from 'vue';
import { markImportSeen } from '../api/imports';
import { hasResult, type ImportRun } from '../logic/import-result';

export function useSeenResult(isOpen: Ref<boolean>, run: Ref<ImportRun>) {
  function markSeen() {
    const shown = run.value;
    // In a hidden tab nobody has seen it yet.
    if (!isOpen.value || document.visibilityState !== 'visible') return;
    if (shown.stage !== 'ended' || !hasResult(shown.report)) return;
    markImportSeen(shown.report.id).catch((error: unknown) => {
      // It is then shown once more, which does no harm.
      console.warn('The result could not be marked as seen.', error);
    });
  }

  watch([isOpen, run], markSeen);
  document.addEventListener('visibilitychange', markSeen);
  onScopeDispose(() => {
    document.removeEventListener('visibilitychange', markSeen);
  });
}
