/**
 * The ride list. Made once in the app frame, so that it can be asked for again from there when
 * an import ends (AC-12).
 */
import type { InjectionKey } from 'vue';
import { getRides } from '../api/rides';
import type { Ride } from '../contract';
import { createPageContent, type PageContentSource } from './page-content';

export type Rides = PageContentSource<Ride[]>;

export const RIDES: InjectionKey<Rides> = Symbol('rides');

export function createRides(checkRunning: () => Promise<boolean>): Rides {
  return createPageContent(getRides, checkRunning);
}
