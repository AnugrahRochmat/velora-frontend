import { inject } from 'vue';
import { IMPORT_PANEL } from '../../state/import-panel';

export function useImportPanel() {
  const panel = inject(IMPORT_PANEL);
  if (!panel) throw new Error('The import panel only works inside the app.');
  return panel;
}
