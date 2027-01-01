<!-- Every file that was not imported, with its reason. Never shortened. -->
<script setup lang="ts">
defineProps<{ files: { name: string; reason: string }[] }>();
</script>

<template>
  <div class="failed-files">
    <h3>What went wrong</h3>
    <ul>
      <li v-for="(file, index) in files" :key="index">
        <strong>{{ file.name }}</strong>
        <span class="quiet">{{ file.reason }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.failed-files {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

h3 {
  margin: 0;
  font-size: var(--text-body);
  font-weight: 600;
}

ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-3) 0;
  border-bottom: var(--border) solid var(--line);
}

strong {
  overflow-wrap: anywhere;
  font-weight: 600;
}

span {
  font-size: var(--text-small);
}
</style>
