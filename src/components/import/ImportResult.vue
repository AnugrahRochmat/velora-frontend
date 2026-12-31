<script setup lang="ts">
import { computed } from 'vue';
import { importResult } from '../../logic/import-result';
import { useImportPanel } from './use-import-panel';

defineEmits<{ seeRides: [] }>();

const panel = useImportPanel();
const result = computed(() =>
  panel.run.value.stage === 'ended' ? importResult(panel.run.value.report, new Date()) : undefined,
);
</script>

<template>
  <div v-if="result" class="result">
    <div class="intro">
      <h2 tabindex="-1" data-view-heading>{{ result.heading }}</h2>
      <p class="quiet">{{ result.sentence }}</p>
    </div>
    <div v-if="result.added" class="row">
      <span class="mark">
        <svg class="icon" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
          <path d="M3 8.5 6.5 12 13 4.5" />
        </svg>
      </span>
      <span class="count">{{ result.added.count }}</span>
      <div class="what">
        <strong>Added</strong>
        <ul>
          <li v-for="(name, index) in result.added.rideNames" :key="index">{{ name }}</li>
        </ul>
        <span v-if="result.added.moreRides">{{ result.added.moreRides }}</span>
      </div>
    </div>
    <div v-if="result.added" class="buttons">
      <button type="button" class="button-primary" @click="$emit('seeRides')">
        See your rides
      </button>
      <button type="button" class="button-secondary" @click="panel.importMore">Import more</button>
    </div>
    <div v-else class="buttons">
      <button type="button" class="button-primary" @click="panel.importMore">Import more</button>
      <button type="button" class="button-secondary" @click="panel.close">Close</button>
    </div>
  </div>
</template>

<style scoped>
.result {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.intro {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  padding: var(--space-3) 0;
  border-bottom: var(--border) solid var(--line);
}

.mark {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--sunk);
  color: var(--better);
}

.count {
  min-width: 40px;
  font-family: var(--font-display);
  font-size: var(--num-l);
  font-weight: 600;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.what {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding-top: var(--space-1);
  line-height: 1.35;
}

strong {
  font-weight: 600;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

ul,
.what > span {
  font-size: var(--text-small);
  font-variant-numeric: tabular-nums;
  color: var(--ink-2);
}

.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}
</style>
