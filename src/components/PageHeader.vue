<script setup lang="ts">
import ImportButton from './import/ImportButton.vue';
import PageHeading from './PageHeading.vue';

defineProps<{ text: string; sentence?: string }>();
</script>

<!-- The top row of every page: heading left, Import rides right (AC-1). -->
<template>
  <div class="page-header">
    <div class="titles">
      <PageHeading :text="text" />
      <p v-if="sentence" class="quiet">{{ sentence }}</p>
    </div>
    <ImportButton />
  </div>
</template>

<style scoped>
.page-header {
  align-self: stretch;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4) var(--space-5);
}

.titles {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: var(--space-2);
}

p {
  max-width: 62ch;
}
</style>
