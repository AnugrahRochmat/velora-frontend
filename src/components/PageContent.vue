<script setup lang="ts" generic="T">
import { inject } from 'vue';
import { usePageContent } from '../state/page-content';
import { CHECK_RUNNING } from '../state/running';
import LoadFailed from './LoadFailed.vue';
import LoadingPlaceholders from './LoadingPlaceholders.vue';
import { FOCUS_PAGE_HEADING } from './page-heading-focus';

const props = defineProps<{ load: () => Promise<T>; loadingText: string }>();
defineSlots<{ default: (slot: { content: T }) => unknown }>();

const checkRunning = inject(CHECK_RUNNING);
const focusPageHeading = inject(FOCUS_PAGE_HEADING);
if (!checkRunning || !focusPageHeading) throw new Error('PageContent only works inside the app.');

const { state, retry } = usePageContent(() => props.load(), checkRunning);

/** The button goes away with the message, so focus moves to the heading. */
function tryAgain() {
  void focusPageHeading?.();
  void retry();
}
</script>

<!-- Everything a page loads goes in here. The page's heading stays outside, above it. -->
<template>
  <LoadingPlaceholders v-if="state.status === 'loading'" :text="loadingText" />
  <LoadFailed v-else-if="state.status === 'failed'" @retry="tryAgain" />
  <slot v-else :content="state.content" />
</template>
