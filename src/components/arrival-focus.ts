/** Where focus goes when a page is reached without the menu (AC-10, AC-11). */
import { nextTick, type Ref } from 'vue';
import type { RouteLocationNormalized, Router } from 'vue-router';

/** On the way back from a ride's page, its date in the list; otherwise nothing. */
function openedDate(area: HTMLElement, from: RouteLocationNormalized) {
  const { id } = from.params;
  if (from.meta.menuPath !== '/rides' || typeof id !== 'string') return null;
  return area.querySelector<HTMLElement>(`[data-ride-id="${id}"]`);
}

function focusArrival(area: HTMLElement, from: RouteLocationNormalized, isReturn: boolean) {
  const heading = area.querySelector('h1');
  if (isReturn) (openedDate(area, from) ?? heading)?.focus({ preventScroll: true });
  else heading?.focus();
}

/**
 * A ride's page focuses its heading. Back to Rides focuses the date of the ride that was open,
 * or else the heading, and leaves the scroll position to the router.
 */
export function useArrivalFocus(router: Router, pageArea: Readonly<Ref<HTMLElement | null>>) {
  let isHistoryMove = false;
  // Called for Back and Forward only.
  router.options.history.listen(() => (isHistoryMove = true));

  router.afterEach(async (to, from) => {
    const isReturn = isHistoryMove && to.path === '/rides';
    isHistoryMove = false;
    if (!isReturn && !to.meta.menuPath) return;
    await nextTick();
    if (pageArea.value) focusArrival(pageArea.value, from, isReturn);
  });
}
