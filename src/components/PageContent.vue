<script setup lang="ts" generic="T">
import { inject } from 'vue';
import type { PageContentSource } from '../state/page-content';
import LoadFailed from './LoadFailed.vue';
import LoadingPlaceholders from './LoadingPlaceholders.vue';
import { FOCUS_PAGE_HEADING } from './page-heading-focus';

const props = defineProps<{
  source: PageContentSource<T>;
  loadingText: string;
  placeholders?: 'rides';
}>();
defineSlots<{ default: (slot: { content: T }) => unknown }>();

const focusPageHeading = inject(FOCUS_PAGE_HEADING);
if (!focusPageHeading) throw new Error('PageContent only works inside the app.');

const state = props.source.state;
void props.source.show();

/** The button goes away with the message, so focus moves to the heading. */
function tryAgain() {
  void focusPageHeading?.();
  void props.source.show();
}
</script>

<!-- Everything a page loads goes in here. The page's heading stays outside, above it. -->
<template>
  <LoadingPlaceholders
    v-if="state.status === 'loading'"
    :text="loadingText"
    :shape="placeholders"
  />
  <LoadFailed v-else-if="state.status === 'failed'" @retry="tryAgain" />
  <slot v-else :content="state.content" />
</template>
