<script setup lang="ts">
defineProps<{ text: string }>();
</script>

<!-- tabindex lets focus move here after a menu choice, without adding a Tab stop. -->
<template>
  <h1 tabindex="-1">{{ text }}</h1>
</template>

<style scoped>
h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-h1);
  font-weight: 600;
  line-height: 1.06;
  letter-spacing: -0.01em;
  text-wrap: balance;
}
</style>
