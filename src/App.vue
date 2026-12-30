<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue';
import { RouterView } from 'vue-router';
import SideMenu from './components/SideMenu.vue';

const pageArea = useTemplateRef<HTMLElement>('pageArea');

/** Also brings the heading into view in a narrow window, where the menu is above it. */
async function focusPageHeading() {
  await nextTick();
  pageArea.value?.querySelector('h1')?.focus();
}
</script>

<template>
  <a class="skip-link" href="#content" @click.prevent="focusPageHeading">Skip to content</a>
  <SideMenu @choose="focusPageHeading" />
  <main id="content" ref="pageArea">
    <RouterView />
  </main>
</template>

<style scoped>
.skip-link {
  position: absolute;
  left: -9999px;
}

.skip-link:focus {
  left: var(--space-2);
  top: var(--space-2);
  z-index: 1;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-m);
  background: var(--brand);
  color: var(--on-brand);
  font-weight: 600;
}

main {
  flex: 999 1 560px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-5);
  padding: var(--space-6) var(--space-7) 64px;
}

@media (max-width: 599px) {
  main {
    padding-inline: var(--space-5);
  }
}
</style>
