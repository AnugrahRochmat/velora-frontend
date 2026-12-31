<script setup lang="ts">
import { useImportPanel } from './use-import-panel';

const panel = useImportPanel();
</script>

<template>
  <button type="button" class="button-primary" data-import-button @click="panel.open">
    <svg class="icon" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
      <path d="M8 11V3M4.5 6.5 8 3l3.5 3.5M3 13h10" />
    </svg>
    <span>Import rides</span>
  </button>
</template>

<style scoped>
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
}
</style>
