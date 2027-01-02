<script setup lang="ts">
import { SHAPE_BOX } from '../../logic/ride-shape';

defineProps<{ path: string }>();

const VIEW_BOX = `0 0 ${String(SHAPE_BOX.width)} ${String(SHAPE_BOX.height)}`;
</script>

<!-- A picture only: the Distance and Climbing columns give the numbers. -->
<template>
  <svg aria-hidden="true" :width="SHAPE_BOX.width" :height="SHAPE_BOX.height" :viewBox="VIEW_BOX">
    <path :d="path" />
  </svg>
</template>

<style scoped>
svg {
  display: block;
  fill: var(--brand);
  stroke: var(--accent);
  stroke-width: 1.2;
  stroke-linejoin: round;
}
</style>
