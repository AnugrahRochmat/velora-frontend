<script setup lang="ts">
defineProps<{
  name: string;
  /** Only the sorted column has a direction. */
  direction?: 'ascending' | 'descending';
  /** In the columns aligned right, the arrow is on the left, so that the name stays aligned. */
  arrowFirst?: boolean;
}>();
const emit = defineEmits<{ select: [] }>();

const ARROWS = { ascending: '↑', descending: '↓' };
</script>

<!-- AC-7. The arrow's room is always kept, so headings do not move. -->
<template>
  <th scope="col" :aria-sort="direction">
    <button
      type="button"
      :class="{ 'arrow-first': arrowFirst }"
      :aria-label="`Sort by ${name.toLowerCase()}`"
      @click="emit('select')"
    >
      <span>{{ name }}</span>
      <span class="arrow" aria-hidden="true">{{ direction ? ARROWS[direction] : '' }}</span>
    </button>
  </th>
</template>

<style scoped>
button {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ink);
  font: inherit;
  cursor: pointer;
}

.arrow-first {
  flex-direction: row-reverse;
}

.arrow {
  width: 12px;
}
</style>
