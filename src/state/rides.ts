/**
 * The ride list. Made once in the app frame, so that it can be asked for again from there when
 * an import ends (AC-12), and so that it is found as it was left (AC-11). A reload starts anew.
 */
import { shallowReadonly, shallowRef, type InjectionKey } from 'vue';
import { getRides } from '../api/rides';
import { DEFAULT_VIEW, type ListView } from '../logic/ride-list';
import { createPageContent } from './page-content';

export type Rides = ReturnType<typeof createRides>;

export const RIDES: InjectionKey<Rides> = Symbol('rides');

export function createRides(checkRunning: () => Promise<boolean>) {
  const view = shallowRef<ListView>(DEFAULT_VIEW);
  return {
    ...createPageContent(getRides, checkRunning),
    view: shallowReadonly(view),
    changeView: (changes: Partial<ListView>) => {
      view.value = { ...view.value, ...changes };
    },
  };
}
