<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import { importResult } from '../../logic/import-result';
import DropArea from './DropArea.vue';
import ImportNotice from './ImportNotice.vue';
import ImportProgress from './ImportProgress.vue';
import ImportResult from './ImportResult.vue';
import PanelSurface from './PanelSurface.vue';
import { useImportPanel } from './use-import-panel';

defineEmits<{ seeRides: [] }>();

const panel = useImportPanel();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const title = useTemplateRef<HTMLElement>('title');
let pressedOnDimmed = false;

/** Said once each: the start and the result, not every file. */
const announcement = computed(() => {
  const run = panel.run.value;
  // Only an import this tab sends has just started; one shown again has not.
  if (panel.isSending.value) return run.stage === 'running' && run.report ? 'Import started' : '';
  return panel.view.value === 'result' && run.stage === 'ended'
    ? importResult(run.report, new Date()).heading
    : '';
});

watch(panel.isOpen, (isOpen) => {
  if (!isOpen) {
    dialog.value?.close();
    return;
  }
  dialog.value?.showModal();
  title.value?.focus();
});

/** What takes the place of the focused element gets the focus. */
watch(panel.view, async (view, previous) => {
  // Loading takes and gives nothing to focus: the focus stays on the panel heading.
  if (view === 'loading' || previous === 'loading') return;
  // Read before the views are swapped, while the focused element is still there.
  if (!dialog.value?.contains(document.activeElement)) return;
  await nextTick();
  const next = view === 'drop' ? '[data-choose-files]' : '[data-view-heading]';
  dialog.value.querySelector<HTMLElement>(next)?.focus();
});

/**
 * A browser may close the dialog by itself. It reports this only with its next frame, by when the
 * panel may have been opened again.
 */
function noteClosed() {
  if (!dialog.value?.open) panel.close();
}

function notePress(event: MouseEvent) {
  pressedOnDimmed = event.target === dialog.value;
}

/** A click counts as outside only when it also began there, not when text was being selected. */
function closeFromDimmed(event: MouseEvent) {
  if (pressedOnDimmed && event.target === dialog.value) panel.close();
}
</script>

<!-- A modal dialog: the browser keeps focus inside, closes on Esc and makes the page inert. -->
<template>
  <dialog
    ref="dialog"
    aria-labelledby="import-title"
    @cancel.prevent="panel.close"
    @close="noteClosed"
    @mousedown="notePress"
    @click="closeFromDimmed"
  >
    <PanelSurface>
      <div class="panel">
        <header>
          <h1 id="import-title" ref="title" tabindex="-1">Import rides</h1>
          <button type="button" class="close" aria-label="Close import" @click="panel.close">
            <svg class="icon" aria-hidden="true" width="20" height="20" viewBox="0 0 16 16">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        </header>
        <span class="visually-hidden" role="status" data-announcement>{{ announcement }}</span>
        <p v-if="panel.view.value === 'loading'" class="quiet" role="status">Loading your import</p>
        <ImportProgress v-else-if="panel.view.value === 'progress'" />
        <ImportResult v-else-if="panel.view.value === 'result'" @see-rides="$emit('seeRides')" />
        <template v-else>
          <ImportNotice
            v-if="panel.run.value.stage === 'failed'"
            heading="The import couldn’t start."
          >
            Something went wrong. Your rides are safe on this computer. Try again.
          </ImportNotice>
          <DropArea />
        </template>
      </div>
    </PanelSurface>
  </dialog>
</template>

<style scoped>
/* On the right, over the full height, never wider than the window. */
dialog {
  width: 520px;
  max-width: 100%;
  height: 100%;
  max-height: 100%;
  margin: 0 0 0 auto;
  padding: 0;
  /* The surface inside scrolls, so that what lies over it does not move with the content. */
  overflow: hidden;
  border: 0;
  background: var(--surface);
  color: var(--ink);
}

dialog::backdrop {
  background: var(--scrim);
}

.panel {
  display: flex;
  min-height: 100%;
  flex-direction: column;
  gap: 28px;
  padding: 32px 36px;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-panel-title);
  font-weight: 600;
  line-height: 1.06;
  letter-spacing: -0.01em;
}

.close {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: var(--radius-m);
  background: transparent;
  color: var(--ink);
  cursor: pointer;
}

.close:hover {
  background: var(--sunk);
}

/* The views are components of their own, so their headings are reached from here. */
.panel :deep(h2) {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.2;
}

@media (max-width: 599px) {
  .panel {
    padding-inline: var(--space-5);
  }
}
</style>
