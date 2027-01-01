<script setup lang="ts">
import { computed } from 'vue';
import { importResult } from '../../logic/import-result';
import CountRow from './CountRow.vue';
import FailedFiles from './FailedFiles.vue';
import ResultButtons from './ResultButtons.vue';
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
    <div v-if="result.added || result.skipped || result.failed">
      <CountRow v-if="result.added" kind="added" label="Added" :count="result.added.count">
        <ul>
          <li v-for="(name, index) in result.added.rideNames" :key="index">{{ name }}</li>
        </ul>
        <span v-if="result.added.moreRides">{{ result.added.moreRides }}</span>
      </CountRow>
      <CountRow v-if="result.skipped" kind="skipped" label="Skipped" :count="result.skipped.count">
        <span v-for="note in result.skipped.notes" :key="note">{{ note }}</span>
      </CountRow>
      <CountRow
        v-if="result.failed"
        kind="failed"
        label="Not imported"
        :count="result.failed.count"
      />
    </div>
    <FailedFiles v-if="result.failed" :files="result.failed.files" />
    <p v-if="result.notRead" class="quiet not-read">{{ result.notRead }}</p>
    <ResultButtons :choices="result.choices" @see-rides="$emit('seeRides')" />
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

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.not-read {
  font-size: var(--text-small);
}
</style>
