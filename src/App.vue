<script setup lang="ts">
import { nextTick, provide, useTemplateRef, watch } from 'vue';
import { RouterView, useRoute, useRouter } from 'vue-router';
import { useArrivalFocus } from './components/arrival-focus';
import { useWindowFileDrag } from './components/import/file-drag';
import ImportPanel from './components/import/ImportPanel.vue';
import NotRunning from './components/NotRunning.vue';
import { FOCUS_PAGE_HEADING } from './components/page-heading-focus';
import SideMenu from './components/SideMenu.vue';
import { NARROW_WINDOW_QUERY } from './config';
import { createImportPanel, IMPORT_PANEL } from './state/import-panel';
import { createRides, RIDES } from './state/rides';
import { CHECK_RUNNING, useRunningCheck } from './state/running';

const { isRunning, check, retry } = useRunningCheck();
const pageArea = useTemplateRef<HTMLElement>('pageArea');

/** Also brings the heading into view in a narrow window, where the menu is above it. */
async function focusPageHeading() {
  await nextTick();
  pageArea.value?.querySelector('h1')?.focus();
}

const importPanel = createImportPanel(check);
const route = useRoute();
const router = useRouter();
useWindowFileDrag();

const rides = createRides(check);
useArrivalFocus(router, pageArea, rides.whenSettled);
// AC-12: when this tab's import ends, however it ends, the list is asked for again.
watch(importPanel.isSending, (isSending) => {
  if (!isSending) void rides.update();
});

// The panel has no address, so a change of page closes it.
watch(() => route.path, importPanel.close);

/** The focus goes back to where the panel was opened from, or to the page's heading. */
watch(
  importPanel.isOpen,
  async (isOpen) => {
    if (isOpen) return;
    const button = pageArea.value?.querySelector<HTMLElement>('[data-import-button]');
    if (button) button.focus();
    else await focusPageHeading();
  },
  { flush: 'post' },
);

async function seeRides() {
  importPanel.close();
  rides.startOver();
  // Opening Rides asks for the list by itself; when it is already open, ask here.
  if (route.path === '/rides') void rides.update();
  else await router.push('/rides');
  await focusPageHeading();
}

/** The not-running screen and the page take each other's place, without losing the focus. */
watch(isRunning, async (isBack) => {
  if (!isBack) importPanel.clear();
  // Read before the screen is swapped, while the focused element is still there.
  const hadFocus = pageArea.value?.contains(document.activeElement);
  if (hadFocus) await focusPageHeading();
  else await nextTick();
  if (!isBack && window.matchMedia(NARROW_WINDOW_QUERY).matches) {
    pageArea.value?.querySelector('h1')?.scrollIntoView();
  }
});

provide(CHECK_RUNNING, check);
provide(IMPORT_PANEL, importPanel);
provide(RIDES, rides);
provide(FOCUS_PAGE_HEADING, focusPageHeading);
</script>

<template>
  <a class="skip-link" href="#content" @click.prevent="focusPageHeading">Skip to content</a>
  <SideMenu @choose="focusPageHeading" />
  <main id="content" ref="pageArea">
    <NotRunning v-if="!isRunning" :retry="retry" />
    <RouterView v-else />
  </main>
  <ImportPanel @see-rides="seeRides" />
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
