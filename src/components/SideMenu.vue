<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router';
import { MENU_GROUPS } from '../pages';
import VeloraMark from './VeloraMark.vue';

const emit = defineEmits<{ choose: [] }>();
const route = useRoute();

async function choose(event: MouseEvent, navigate: (event: MouseEvent) => Promise<unknown>) {
  await navigate(event);
  // The router leaves clicks such as Ctrl+click to the browser. Those choose nothing here.
  if (event.defaultPrevented) emit('choose');
}
</script>

<template>
  <aside>
    <div class="brand">
      <VeloraMark />
      <span class="name">Velora</span>
    </div>
    <nav aria-label="Velora">
      <div
        v-for="group in MENU_GROUPS"
        :key="group.heading ?? group.pages[0]?.path"
        class="group"
        :role="group.heading ? 'group' : undefined"
        :aria-labelledby="group.heading ? `menu-${group.heading}` : undefined"
      >
        <span v-if="group.heading" :id="`menu-${group.heading}`" class="group-heading">
          {{ group.heading }}
        </span>
        <RouterLink
          v-for="page in group.pages"
          :key="page.path"
          v-slot="{ href, navigate, isExactActive }"
          :to="page.path"
          custom
        >
          <a
            :href="href"
            :aria-current="isExactActive || route.meta.menuPath === page.path ? 'page' : undefined"
            @click="choose($event, navigate)"
          >
            {{ page.name }}
          </a>
        </RouterLink>
      </div>
    </nav>
    <p class="tagline">Every ride moves you forward</p>
  </aside>
</template>

<style scoped>
aside {
  flex: 1 1 212px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 32px;
  padding: var(--space-6) 20px 32px;
  background: var(--bg);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 0 14px;
}

.name {
  font-family: var(--font-display);
  font-size: 30px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.01em;
}

nav {
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: var(--space-5);
}

.group {
  flex: 1 1 160px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.group-heading {
  padding: 0 14px var(--space-1);
  font-size: var(--text-small);
  color: var(--ink-2);
}

a {
  display: flex;
  align-items: center;
  min-height: 44px;
  padding: 0 14px;
  border-radius: var(--radius-m);
  color: var(--ink);
  text-decoration: none;
}

a:hover {
  background: var(--sunk);
}

a[aria-current='page'] {
  font-weight: 600;
  background: var(--accent-soft);
}

.tagline {
  margin: 0;
  padding: 0 14px;
  font-size: var(--text-small);
  line-height: 1.4;
  color: var(--ink-2);
}
</style>
