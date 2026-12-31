<script setup lang="ts">
import { ref } from 'vue';
import PageHeading from './PageHeading.vue';

const props = defineProps<{ retry: () => Promise<boolean> }>();

const isChecking = ref(false);
const announcement = ref('');

async function tryAgain() {
  // Not `disabled`, which would drop the focus from the button.
  if (isChecking.value) return;
  isChecking.value = true;
  // Emptied first, so that the same words are announced again.
  announcement.value = '';
  const isRunning = await props.retry();
  isChecking.value = false;
  if (!isRunning) announcement.value = 'Still not running';
}
</script>

<!-- AC-12: takes the place of the page. The menu stays. -->
<template>
  <div class="message">
    <div role="alert">
      <PageHeading text="Velora has stopped." />
    </div>
    <p class="lead">
      This page is still open, but Velora isn’t running anymore. Your rides are safe on this
      computer.
    </p>
    <p>Start it from the Velora folder: double-click <strong>Start Velora</strong>.</p>
    <div class="retry">
      <button type="button" class="button-primary" :aria-disabled="isChecking" @click="tryAgain">
        {{ isChecking ? 'Checking…' : 'Try again' }}
      </button>
      <span class="quiet">Velora also checks again every few seconds.</span>
      <span class="visually-hidden" role="status">{{ announcement }}</span>
    </div>
  </div>
</template>

<style scoped>
.message {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-5);
  max-width: 720px;
  padding-top: 72px;
}

/* As drawn: the heading has the size of a verdict. */
.message h1 {
  font-size: var(--text-verdict);
}

.retry {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
}
</style>
