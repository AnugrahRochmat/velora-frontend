import type { Component } from 'vue';
import { createRouter, type Router, type RouterHistory } from 'vue-router';
import NotReadyPage from './pages/NotReadyPage.vue';
import RidesPage from './pages/RidesPage.vue';
import SettingsPage from './pages/SettingsPage.vue';
import { PAGES, START_PATH } from './pages';

declare module 'vue-router' {
  interface RouteMeta {
    pageName?: string;
  }
}

/** A page that is not listed here shows "not ready yet". All are bundled together. */
const BUILT_PAGES: Partial<Record<string, Component>> = {
  '/rides': RidesPage,
  '/settings': SettingsPage,
};

export function createAppRouter(history: RouterHistory): Router {
  const router = createRouter({
    history,
    routes: [
      ...PAGES.map((page) => ({
        path: page.path,
        component: BUILT_PAGES[page.path] ?? NotReadyPage,
        meta: { pageName: page.name },
      })),
      // AC-6: "/" and any address that does not exist open the start page.
      { path: '/:unknown(.*)*', redirect: START_PATH },
    ],
  });

  router.afterEach((to) => {
    document.title = to.meta.pageName ? `${to.meta.pageName} · Velora` : 'Velora';
  });

  return router;
}
