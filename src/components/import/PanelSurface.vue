<!-- The panel's area. While a result shows, all of it takes dropped files (AC-2). -->
<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import { pickedFromDrop } from '../../state/dropped-files';
import { useDropTarget } from './file-drag';
import { useImportPanel } from './use-import-panel';

const panel = useImportPanel();
const surface = useTemplateRef<HTMLElement>('surface');
const takesDrops = computed(() => panel.view.value === 'result');

const { isOver, handlers } = useDropTarget((data) => {
  void panel.begin(pickedFromDrop(data));
  // A drag can leave the focus anywhere, so it is moved to the progress that takes over.
  void nextTick(() => surface.value?.querySelector<HTMLElement>('[data-view-heading]')?.focus());
});

// A result that goes away while files are held over it leaves nothing behind.
watch(takesDrops, () => (isOver.value = false));
</script>

<template>
  <div ref="surface" class="surface" data-panel-surface v-on="takesDrops ? handlers : {}">
    <div class="scroller">
      <slot />
    </div>
    <div v-if="isOver" class="drop-layer" data-drop-layer>
      <svg class="icon" aria-hidden="true" width="40" height="40" viewBox="0 0 16 16">
        <path d="M8 11V3M4.5 6.5 8 3l3.5 3.5M3 13h10" />
      </svg>
      <strong>Drop your .fit files here</strong>
    </div>
  </div>
</template>

<style scoped>
.surface {
  position: relative;
  height: 100%;
}

.scroller {
  height: 100%;
  overflow-y: auto;
}

/* Lets the pointer through, so that the layer itself never causes a "drag left". */
.drop-layer {
  position: absolute;
  inset: var(--space-3);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: var(--space-5);
  border: 2px solid var(--accent);
  border-radius: var(--radius-l);
  background: var(--accent-soft);
  color: var(--ink);
  text-align: center;
  pointer-events: none;
}

strong {
  font-family: var(--font-display);
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.2;
}
</style>
