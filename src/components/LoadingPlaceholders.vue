<script setup lang="ts">
defineProps<{ text: string }>();
</script>

<!-- AC-11: static blocks where the content will be. No spinner, numbers or "no data". -->
<template>
  <div class="loading" role="status">
    <span class="quiet">{{ text }}</span>
    <div class="blocks" aria-hidden="true">
      <span class="first"></span>
      <span></span>
      <span></span>
      <span></span>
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
  height: 58px;
  /* Drawn with 8px corners, between the two radius tokens. */
  border-radius: 8px;
  background: var(--sunk);
}

.blocks > .first {
  width: 540px;
  max-width: 100%;
  height: 56px;
}
</style>
