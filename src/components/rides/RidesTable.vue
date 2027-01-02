<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { RouterLink } from 'vue-router';
import type { Ride } from '../../contract';
import { rideRow, type Sort, type SortColumn } from '../../logic/ride-list';
import { NOT_RECORDED } from '../../logic/ride-values';
import { ridePath } from '../../pages';
import RideShape from './RideShape.vue';
import { useScrollsSideways } from './scrolls-sideways';
import SortHeading from './SortHeading.vue';

const props = defineProps<{ rides: Ride[]; sort: Sort }>();
const emit = defineEmits<{ sort: [column: SortColumn] }>();

const COLUMNS = [
  { key: 'distance', heading: 'Distance' },
  { key: 'time', heading: 'Time' },
  { key: 'speed', heading: 'Speed' },
  { key: 'heartRate', heading: 'Heart rate' },
  { key: 'cadence', heading: 'Cadence' },
  { key: 'climbing', heading: 'Climbing' },
] as const;

const rows = computed(() => {
  const now = new Date();
  return props.rides.map((ride) => rideRow(ride, now));
});

const directionOf = (column: SortColumn) =>
  props.sort.column === column ? props.sort.direction : undefined;

const box = useTemplateRef<HTMLElement>('box');
const isScrolling = useScrollsSideways(box);
const dates = () => [...(box.value?.querySelectorAll<HTMLElement>('a.date') ?? [])];

defineExpose({
  focusDate: (row: number, options?: FocusOptions) => dates()[row]?.focus(options),
  /** -1 for anything that is not a ride's date. */
  rowOfDate: (element: Element) => dates().findIndex((date) => date === element),
});
</script>

<!-- In a narrow window the table scrolls in this box, which then takes focus for the keyboard. -->
<template>
  <div
    ref="box"
    class="box"
    :tabindex="isScrolling ? 0 : undefined"
    :role="isScrolling ? 'region' : undefined"
    :aria-label="isScrolling ? 'Ride table' : undefined"
  >
    <table>
      <thead>
        <tr>
          <SortHeading
            class="ride"
            name="Ride"
            :direction="directionOf('date')"
            @select="emit('sort', 'date')"
          />
          <th scope="col" class="profile"><span>Profile</span></th>
          <SortHeading
            v-for="column in COLUMNS"
            :key="column.key"
            :class="column.key"
            :name="column.heading"
            :direction="directionOf(column.key)"
            arrow-first
            @select="emit('sort', column.key)"
          />
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id">
          <th scope="row" class="ride">
            <RouterLink
              class="date"
              :to="ridePath(row.id)"
              :aria-label="row.linkName"
              :data-ride-id="row.id"
            >
              {{ row.date }}
            </RouterLink>
            <span class="detail">{{ row.timeOfDay }}</span>
          </th>
          <td class="profile">
            <RideShape v-if="row.profile" :path="row.profile" />
            <span v-else class="detail">{{ NOT_RECORDED }}</span>
          </td>
          <td v-for="column in COLUMNS" :key="column.key" :class="column.key">
            <template v-if="row[column.key]">
              {{ row[column.key]?.number }}
              <span v-if="row[column.key]?.unit" class="detail">{{ row[column.key]?.unit }}</span>
            </template>
            <span v-else class="detail">{{ NOT_RECORDED }}</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
/* The room above keeps the box from cutting off the focus ring of a heading. */
.box {
  align-self: stretch;
  overflow-x: auto;
  margin-top: calc(-1 * var(--space-2));
  padding-top: var(--space-2);
}

/* The sizes are those of the drawn Rides screen. */
table {
  width: 100%;
  min-width: 880px;
  border-collapse: separate;
  border-spacing: 0;
  font-variant-numeric: tabular-nums;
}

thead th {
  height: 50px;
  padding: 0 var(--space-2) 6px;
  border-bottom: 2px solid var(--ink);
  font-size: var(--text-small);
  font-weight: 500;
  text-align: right;
  white-space: nowrap;
}

tbody th,
tbody td {
  height: 62px;
  padding: 10px var(--space-2);
  border-bottom: var(--border) solid var(--line);
  font-weight: 400;
  text-align: right;
  white-space: nowrap;
}

thead th.ride,
tbody th.ride,
thead th.profile,
tbody td.profile {
  text-align: left;
}

/* The drawn column widths. */
thead th.ride {
  width: 19%;
}

thead th.profile {
  width: 15%;
  font-weight: 400;
  color: var(--ink-2);
}

thead th.distance,
thead th.heartRate {
  width: 12%;
}

thead th.time,
thead th.speed {
  width: 11%;
}

thead th.cadence,
thead th.climbing {
  width: 10%;
}

tbody tr:last-child > * {
  border-bottom: 0;
}

tbody tr:hover > * {
  background: var(--bg);
}

.date {
  display: block;
  font-weight: 600;
  line-height: 1.3;
  color: var(--accent);
  text-underline-offset: 3px;
}

.date:hover {
  color: var(--ink);
}

.detail {
  font-size: var(--text-caption);
  font-weight: 400;
  color: var(--ink-2);
}

tbody td.distance {
  font-weight: 600;
}
</style>
