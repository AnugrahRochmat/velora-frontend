<script setup lang="ts">
const emit = defineEmits<{ clear: [] }>();
</script>

<!-- AC-9 -->
<template>
  <div class="nothing">
    <h2>No rides match these filters.</h2>
    <p class="quiet">Try a wider distance or less climbing.</p>
    <button type="button" class="button-secondary" @click="emit('clear')">Clear filters</button>
  </div>
</template>

<style scoped>
.nothing {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  padding: 48px 0;
}

h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.2;
}
</style>
