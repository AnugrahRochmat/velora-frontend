<script setup lang="ts">
import { computed, inject } from 'vue';
import PageContent from '../components/PageContent.vue';
import PageHeader from '../components/PageHeader.vue';
import NoRides from '../components/rides/NoRides.vue';
import RidesTable from '../components/rides/RidesTable.vue';
import { ridesSentence } from '../logic/ride-list';
import { RIDES } from '../state/rides';

const rides = inject(RIDES);
if (!rides) throw new Error('The Rides page only works inside the app.');

const sentence = computed(() => {
  const state = rides.state.value;
  return state.status === 'loaded' ? ridesSentence(state.content, new Date()) : undefined;
});
</script>

<template>
  <PageHeader text="Rides" :sentence="sentence" />
  <PageContent :source="rides" loading-text="Loading your rides" placeholders="rides">
    <template #default="{ content }">
      <RidesTable v-if="content.length" :rides="content" />
      <NoRides v-else />
    </template>
  </PageContent>
</template>
