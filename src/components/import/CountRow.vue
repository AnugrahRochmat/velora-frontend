<!-- One of the three numbers of a result. The words carry the meaning; the mark is decoration. -->
<script setup lang="ts">
defineProps<{ kind: 'added' | 'skipped' | 'failed'; label: string; count: number }>();

const MARKS = {
  added: 'M3 8.5 6.5 12 13 4.5',
  skipped: 'M12 3v10M11.5 8 4 3v10z',
  failed: 'M4 4l8 8M12 4l-8 8',
};
</script>

<template>
  <div class="row" data-count-row>
    <span class="mark" :class="kind">
      <svg class="icon" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
        <path :d="MARKS[kind]" />
      </svg>
    </span>
    <span class="count">{{ count }}</span>
    <div class="what">
      <strong>{{ label }}</strong>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  padding: var(--space-3) 0;
  border-bottom: var(--border) solid var(--line);
}

.mark {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--sunk);
}

.added {
  color: var(--better);
}

.skipped {
  color: var(--similar);
}

.failed {
  color: var(--worse);
}

.count {
  min-width: 40px;
  font-family: var(--font-display);
  font-size: var(--num-l);
  font-weight: 600;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.what {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding-top: var(--space-1);
  line-height: 1.35;
}

strong {
  font-weight: 600;
}

/* The notes under the label come from the result, so they are reached from here. */
.what :slotted(*) {
  font-size: var(--text-small);
  font-variant-numeric: tabular-nums;
  color: var(--ink-2);
}
</style>
