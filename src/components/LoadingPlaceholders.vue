<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ text: string; shape?: 'rides' }>();

/** The blocks where the content will be, from the top. */
const BLOCKS = {
  page: ['title', 'row', 'row', 'row'],
  rides: ['sentence', 'filters', 'row', 'row', 'row', 'row', 'row', 'row'],
};

const blocks = computed(() => BLOCKS[props.shape ?? 'page']);
</script>

<!-- AC-11: static blocks where the content will be. No spinner, numbers or "no data". -->
<template>
  <div class="loading" role="status">
    <span class="quiet">{{ text }}</span>
    <div class="blocks" aria-hidden="true">
      <span v-for="(block, index) in blocks" :key="index" :class="block"></span>
    </div>
  </div>
</template>

<style scoped>
.loading {
  align-self: stretch;
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.blocks {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.blocks > span {
  max-width: 100%;
  /* Drawn with 8px corners, between the two radius tokens. */
  border-radius: 8px;
  background: var(--sunk);
}

.row {
  height: 58px;
}

.title {
  width: 540px;
  height: 56px;
}

.sentence {
  width: 420px;
  height: 22px;
}

.filters {
  width: 600px;
  height: 48px;
}
</style>
