<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import type { Ride } from '../../contract';
import { rideRow } from '../../logic/ride-list';
import { NOT_RECORDED } from '../../logic/ride-values';
import RideShape from './RideShape.vue';
import { useScrollsSideways } from './scrolls-sideways';

const props = defineProps<{ rides: Ride[] }>();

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

const box = useTemplateRef<HTMLElement>('box');
const isScrolling = useScrollsSideways(box);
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
          <th scope="col" class="ride">Ride</th>
          <th scope="col" class="profile">Profile</th>
          <th v-for="column in COLUMNS" :key="column.key" scope="col" :class="column.key">
            {{ column.heading }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id">
          <th scope="row" class="ride">
            <span class="date">{{ row.date }}</span>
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
.box {
  align-self: stretch;
  overflow-x: auto;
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
