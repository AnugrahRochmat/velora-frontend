<script setup lang="ts">
import { useThemeChoice, type ThemeChoice } from '../state/theme';
import SegmentedChoice from './SegmentedChoice.vue';

const CHOICES: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const { choice, choose } = useThemeChoice();
</script>

<!-- AC-9: a choice applies at once, so there is no Save button. -->
<template>
  <section aria-labelledby="theme-title">
    <div class="about">
      <h2 id="theme-title">Theme</h2>
      <p>System follows your computer’s light or dark setting.</p>
    </div>
    <div class="control">
      <SegmentedChoice label="Theme" :choices="CHOICES" :selected="choice" @choose="choose" />
    </div>
  </section>
</template>

<style scoped>
section {
  align-self: stretch;
  display: flex;
  flex-wrap: wrap;
  gap: 20px var(--space-7);
  /* With the page's gap, 32px between the heading and the line, as drawn. */
  margin-top: var(--space-2);
  padding: 32px 0;
  border-top: var(--border) solid var(--line);
}

.about {
  flex: 1 1 220px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.2;
}

p {
  max-width: 62ch;
  font-size: var(--text-small);
  color: var(--ink-2);
}

.control {
  flex: 2 1 440px;
  min-width: 0;
}
</style>
