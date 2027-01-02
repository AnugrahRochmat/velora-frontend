<script setup lang="ts">
import { useTemplateRef } from 'vue';
import {
  CLIMBING_CHOICES,
  DISTANCE_CHOICES,
  rideCount,
  type RideFilters,
} from '../../logic/ride-list';
import SegmentedChoice from '../SegmentedChoice.vue';

defineProps<{ filters: RideFilters; matching: number }>();
const emit = defineEmits<{ change: [filters: Partial<RideFilters>] }>();

const distance = useTemplateRef<{ focusFirst: (options?: FocusOptions) => void }>('distance');
defineExpose({
  focusDistanceAny: (options?: FocusOptions) => distance.value?.focusFirst(options),
});
</script>

<!-- AC-8: a choice applies at once, and the count is announced when it changes. -->
<template>
  <div class="filters">
    <div class="filter">
      <span class="name quiet">Distance</span>
      <SegmentedChoice
        ref="distance"
        label="Distance"
        :choices="DISTANCE_CHOICES"
        :selected="filters.distance"
        @choose="emit('change', { distance: $event })"
      />
    </div>
    <div class="filter">
      <span class="name quiet">Climbing</span>
      <SegmentedChoice
        label="Climbing"
        :choices="CLIMBING_CHOICES"
        :selected="filters.climbing"
        @choose="emit('change', { climbing: $event })"
      />
    </div>
    <span class="count quiet" role="status">{{ rideCount(matching) }}</span>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-4) 32px;
}

.filter {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.name {
  font-size: var(--text-small);
}

.count {
  margin-left: auto;
  /* Level with the words in the buttons, as drawn. */
  padding-bottom: 10px;
}
</style>
