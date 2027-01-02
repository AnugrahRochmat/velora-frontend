/**
 * The ride list. Made once in the app frame, so that it can be asked for again from there when
 * an import ends (AC-12), and so that it is found as it was left (AC-11). A reload starts anew.
 */
import { shallowReadonly, shallowRef, watch, type InjectionKey } from 'vue';
import { getRides } from '../api/rides';
import { DEFAULT_VIEW, type ListView } from '../logic/ride-list';
import { createPageContent } from './page-content';

export type Rides = ReturnType<typeof createRides>;

export const RIDES: InjectionKey<Rides> = Symbol('rides');

export function createRides(checkRunning: () => Promise<boolean>) {
  const view = shallowRef<ListView>(DEFAULT_VIEW);
  const content = createPageContent(getRides, checkRunning);

  /** Resolves once the list is there or has failed, at once when it already has. */
  function whenSettled() {
    return new Promise<void>((resolve) => {
      const stop = watch(content.state, settle);
      function settle() {
        if (content.state.value.status === 'loading') return;
        stop();
        resolve();
      }
      settle();
    });
  }

  return {
    ...content,
    whenSettled,
    view: shallowReadonly(view),
    /** AC-12: "See your rides" shows the list as it first is. */
    startOver: () => {
      view.value = DEFAULT_VIEW;
    },
    changeView: (changes: Partial<ListView>) => {
      view.value = { ...view.value, ...changes };
    },
  };
}
