import type { Component } from 'vue';
import {
  createRouter,
  type RouteLocationNormalized,
  type Router,
  type RouterHistory,
} from 'vue-router';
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

type PageReady = (to: RouteLocationNormalized) => Promise<void>;

const pageReadyWaits = new WeakMap<Router, PageReady>();

/** The app says when a page has its content, so that there is something to scroll. */
export const waitBeforeScrolling = (router: Router, pageReady: PageReady) => {
  pageReadyWaits.set(router, pageReady);
};

export function createAppRouter(history: RouterHistory): Router {
  const router = createRouter({
    history,
    // AC-11: Back and Forward return to where the page was scrolled. Anything else is left alone.
    // Deprecated for `ScrollRestoration` of vue-router/experimental, which may still change.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    scrollBehavior: async (to, _from, savedPosition) => {
      if (!savedPosition) return false;
      await pageReadyWaits.get(router)?.(to);
      // Not when the user has gone elsewhere while the page was loading.
      return router.currentRoute.value === to ? savedPosition : false;
    },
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
