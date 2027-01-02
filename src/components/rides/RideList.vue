<script setup lang="ts">
import { computed, inject, nextTick, ref, useTemplateRef, watch } from 'vue';
import type { Ride } from '../../contract';
import {
  ANY_FILTERS,
  DEFAULT_VIEW,
  filterRides,
  moreRowsLabel,
  nextSort,
  ROWS_PER_PRESS,
  showingText,
  sortRides,
  type ListView,
} from '../../logic/ride-list';
import { RIDES } from '../../state/rides';
import { useKeptFocus } from './keeps-focus';
import NothingMatches from './NothingMatches.vue';
import RideFilters from './RideFilters.vue';
import RidesTable from './RidesTable.vue';

const props = defineProps<{ rides: Ride[] }>();

const held = inject(RIDES);
if (!held) throw new Error('The ride list only works inside the app.');
const view = held.view;

const matching = computed(() =>
  sortRides(filterRides(props.rides, view.value.filters), view.value.sort),
);
const shown = computed(() => matching.value.slice(0, view.value.rowsAsked));

/** Said after a press for more rows. Emptied when the list changes otherwise. */
const announcement = ref('');

function change(changes: Partial<ListView>) {
  announcement.value = '';
  held?.changeView(changes);
}

// So that the same words are announced again after "See your rides".
watch(view, (current) => {
  if (current === DEFAULT_VIEW) announcement.value = '';
});

const filterBar = useTemplateRef<InstanceType<typeof RideFilters>>('filterBar');
const table = useTemplateRef<InstanceType<typeof RidesTable>>('table');
useKeptFocus(() => props.rides, { list: useTemplateRef('list'), table, filterBar });

/** AC-9: keeps the sort. The button goes away, so focus moves to the first filter. */
function clearFilters() {
  change({ filters: ANY_FILTERS });
  filterBar.value?.focusDistanceAny();
}

/** AC-6. After the last press the button is gone, so focus moves to the first row added. */
async function showMore() {
  const firstAdded = shown.value.length;
  held?.changeView({ rowsAsked: view.value.rowsAsked + ROWS_PER_PRESS });
  announcement.value = showingText(shown.value.length, matching.value.length);
  if (shown.value.length < matching.value.length) return;
  await nextTick();
  table.value?.focusDate(firstAdded);
}
</script>

<template>
  <div ref="list" class="list">
    <RideFilters
      ref="filterBar"
      :filters="view.filters"
      :matching="matching.length"
      @change="change({ filters: { ...view.filters, ...$event } })"
    />
    <div class="results">
      <RidesTable
        ref="table"
        :rides="shown"
        :sort="view.sort"
        @sort="change({ sort: nextSort(view.sort, $event) })"
      />
      <NothingMatches v-if="!matching.length" @clear="clearFilters" />
      <button
        v-if="shown.length < matching.length"
        type="button"
        class="button-secondary more"
        @click="showMore"
      >
        {{ moreRowsLabel(view.sort) }}
      </button>
      <div class="visually-hidden" role="status">{{ announcement }}</div>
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

.more {
  align-self: flex-start;
}
</style>
