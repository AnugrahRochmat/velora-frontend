<!-- The two buttons under a result, the first one primary. -->
<script setup lang="ts">
import type { Choices } from '../../logic/import-result';
import ChooseFiles from './ChooseFiles.vue';
import { useImportPanel } from './use-import-panel';

defineProps<{ choices: Choices }>();
defineEmits<{ seeRides: [] }>();

const panel = useImportPanel();
</script>

<template>
  <div class="buttons">
    <template v-if="choices === 'seeRides'">
      <button type="button" class="button-primary" @click="$emit('seeRides')">
        See your rides
      </button>
      <button type="button" class="button-secondary" @click="panel.importMore">Import more</button>
    </template>
    <template v-else>
      <ChooseFiles v-if="choices === 'chooseAgain'" class="button-primary">
        Choose files again
      </ChooseFiles>
      <button v-else type="button" class="button-primary" @click="panel.importMore">
        Import more
      </button>
      <button type="button" class="button-secondary" @click="panel.close">Close</button>
    </template>
  </div>
</template>

<style scoped>
.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}
</style>
