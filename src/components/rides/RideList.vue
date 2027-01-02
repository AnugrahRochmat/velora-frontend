<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import type { Ride } from '../../contract';
import { ANY_FILTERS, filterRides, NEWEST_FIRST, nextSort, sortRides } from '../../logic/ride-list';
import NothingMatches from './NothingMatches.vue';
import RideFilters from './RideFilters.vue';
import RidesTable from './RidesTable.vue';

const props = defineProps<{ rides: Ride[] }>();

// Lost when the page is left. Story VEL-STO-12 moves them to the ride list's state (AC-11).
const sort = ref(NEWEST_FIRST);
const filters = ref(ANY_FILTERS);

const matching = computed(() => sortRides(filterRides(props.rides, filters.value), sort.value));

const filterBar = useTemplateRef<{ focusDistanceAny: () => void }>('filterBar');

/** AC-9: keeps the sort. The button goes away, so focus moves to the first filter. */
function clearFilters() {
  filters.value = ANY_FILTERS;
  filterBar.value?.focusDistanceAny();
}
</script>

<template>
  <div class="list">
    <RideFilters
      ref="filterBar"
      :filters="filters"
      :matching="matching.length"
      @change="filters = { ...filters, ...$event }"
    />
    <div class="results">
      <RidesTable :rides="matching" :sort="sort" @sort="sort = nextSort(sort, $event)" />
      <NothingMatches v-if="!matching.length" @clear="clearFilters" />
    </div>
  </div>
</template>

<style scoped>
/* With the page's gap, the drawn 32px under the heading row. */
.list {
  align-self: stretch;
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 32px;
  margin-top: var(--space-2);
}

.results {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: var(--space-5);
}
</style>
