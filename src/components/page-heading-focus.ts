import type { InjectionKey } from 'vue';

/** Moves focus to the heading of the open page. */
export const FOCUS_PAGE_HEADING: InjectionKey<() => Promise<void>> = Symbol('focus page heading');
