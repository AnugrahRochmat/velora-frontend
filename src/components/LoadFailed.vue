<script setup lang="ts">
defineEmits<{ retry: [] }>();
</script>

<!-- AC-14: one message for the whole page. The heading above and the menu stay. -->
<template>
  <div role="alert">
    <p class="lead"><strong>This page couldn’t load.</strong></p>
    <p class="quiet">
      Velora is running, but something went wrong while getting this page. Your rides are safe on
      this computer.
    </p>
  </div>
  <button type="button" class="button-primary" @click="$emit('retry')">Try again</button>
  <p class="quiet">
    If it keeps happening, close the Velora window and double-click
    <strong>Start Velora</strong> again.
  </p>
</template>
