<script setup lang="ts">
import { useRoute } from 'vue-router';
import PageHeader from '../components/PageHeader.vue';

const route = useRoute();
</script>

<!-- AC-15: the name and one sentence. No placeholders, numbers or "no data". -->
<template>
  <PageHeader :text="route.meta.pageName ?? ''" />
  <p class="lead">This page isn’t ready yet.</p>
</template>
