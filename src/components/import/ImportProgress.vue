<script setup lang="ts">
import { computed } from 'vue';
import { progressOf } from '../../logic/import-result';
import { useImportPanel } from './use-import-panel';

const panel = useImportPanel();
const progress = computed(() =>
  progressOf(panel.run.value.stage === 'running' ? panel.run.value.report : undefined),
);
</script>

<template>
  <div class="progress">
    <h2 tabindex="-1" data-view-heading>{{ progress.heading }}</h2>
    <template v-if="progress.bar">
      <div
        class="bar"
        role="progressbar"
        aria-label="Import progress"
        aria-valuemin="0"
        :aria-valuemax="progress.bar.totalFiles"
        :aria-valuenow="progress.bar.filesRead"
        :aria-valuetext="progress.bar.valueText"
      >
        <span :style="{ width: `${(progress.bar.filesRead / progress.bar.totalFiles) * 100}%` }" />
      </div>
      <p class="quiet file-name">Now reading {{ progress.fileName }}</p>
      <p class="quiet note">You can close this panel. The import keeps going.</p>
    </template>
  </div>
</template>

<style scoped>
.progress {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.bar {
  height: 12px;
  overflow: hidden;
  border-radius: 6px;
  background: var(--sunk);
}

.bar span {
  display: block;
  height: 100%;
  border-right: 3px solid var(--accent);
  border-radius: 6px;
  background: var(--brand);
}

.file-name {
  overflow-wrap: anywhere;
}

.note {
  font-size: var(--text-small);
}
</style>
