import { shallowRef } from 'vue';
import { LOAD_TIMEOUT_MS } from '../config';

export type PageContentState<T> =
  { status: 'loading' } | { status: 'loaded'; content: T } | { status: 'failed' };

/** Fails when the work has not answered in time. A later answer is ignored. */
function within<T>(milliseconds: number, work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`No answer within ${String(milliseconds)} ms`));
    }, milliseconds);
  });
  return Promise.race([work, tooLate]).finally(() => {
    clearTimeout(timer);
  });
}

/** Loads what one page shows, once at the start and again on each retry. */
export function usePageContent<T>(load: () => Promise<T>, checkRunning: () => Promise<boolean>) {
  const state = shallowRef<PageContentState<T>>({ status: 'loading' });

  async function show() {
    state.value = { status: 'loading' };
    try {
      state.value = { status: 'loaded', content: await within(LOAD_TIMEOUT_MS, load()) };
    } catch (error) {
      console.error(error);
      // AC-14: "failed" is only for a running Velora. Otherwise the not-running screen takes
      // the page's place, and the page stays as it is until then.
      if (await checkRunning()) state.value = { status: 'failed' };
    }
  }

  void show();
  return { state, retry: show };
}
