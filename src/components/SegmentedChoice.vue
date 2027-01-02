<script setup lang="ts" generic="T extends string">
import { useTemplateRef } from 'vue';

defineProps<{
  /** The name of the group, for screen readers. */
  label: string;
  choices: readonly { value: T; label: string }[];
  selected: T;
}>();
const emit = defineEmits<{ choose: [value: T] }>();

const group = useTemplateRef<HTMLElement>('group');
defineExpose({
  focusFirst: (options?: FocusOptions) => group.value?.querySelector('button')?.focus(options),
});
</script>

<!-- One of a few choices, which applies at once. -->
<template>
  <div ref="group" class="choices" role="group" :aria-label="label">
    <button
      v-for="choice in choices"
      :key="choice.value"
      type="button"
      :aria-pressed="selected === choice.value"
      @click="emit('choose', choice.value)"
    >
      {{ choice.label }}
    </button>
  </div>
</template>

<style scoped>
.choices {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 2px;
  border-radius: var(--radius-m);
  background: var(--sunk);
}

button {
  min-height: 40px;
  padding: 0 var(--space-4);
  border: 0;
  border-radius: 7px;
  font: inherit;
  font-size: var(--text-small);
  font-weight: 500;
  color: var(--ink);
  background: transparent;
  cursor: pointer;
}

/* The outline, not only the fill, marks the choice in use. */
button[aria-pressed='true'] {
  background: var(--surface);
  box-shadow: 0 0 0 var(--border) var(--field);
}
</style>
