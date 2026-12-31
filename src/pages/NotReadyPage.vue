<script setup lang="ts">
import { useRoute } from 'vue-router';
import PageHeading from '../components/PageHeading.vue';

const route = useRoute();
</script>

<!-- AC-15: the name and one sentence. No placeholders, numbers or "no data". -->
<template>
  <PageHeading :text="route.meta.pageName ?? ''" />
  <p class="lead">This page isn’t ready yet.</p>
</template>

<style scoped>
.lead {
  font-size: var(--text-lead);
  line-height: 1.45;
}
</style>
