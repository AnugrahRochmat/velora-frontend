import type { Component } from 'vue';
import { createRouter, type Router, type RouterHistory } from 'vue-router';
import NotReadyPage from './pages/NotReadyPage.vue';
import RidesPage from './pages/RidesPage.vue';
import SettingsPage from './pages/SettingsPage.vue';
import { PAGES, RIDE_PAGE, START_PATH } from './pages';

declare module 'vue-router' {
  interface RouteMeta {
    pageName?: string;
    /** For a page that is not in the menu: the menu item marked while it is open. */
    menuPath?: string;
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
    // AC-11: Back and Forward return to where the page was scrolled. Anything else is left alone.
    // Deprecated for `ScrollRestoration` of vue-router/experimental, which may still change.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    scrollBehavior: (_to, _from, savedPosition) => savedPosition ?? false,
    routes: [
      ...PAGES.map((page) => ({
        path: page.path,
        component: BUILT_PAGES[page.path] ?? NotReadyPage,
        meta: { pageName: page.name },
      })),
      {
        path: RIDE_PAGE.path,
        component: NotReadyPage,
        meta: { pageName: RIDE_PAGE.name, menuPath: RIDE_PAGE.menuPath },
      },
      // AC-6: "/" and any address that does not exist open the start page.
      { path: '/:unknown(.*)*', redirect: START_PATH },
    ],
  });

  router.afterEach((to) => {
    document.title = to.meta.pageName ? `${to.meta.pageName} · Velora` : 'Velora';
  });

  return router;
}
