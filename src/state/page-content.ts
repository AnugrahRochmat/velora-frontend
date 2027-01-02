import { shallowReadonly, shallowRef } from 'vue';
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

export type PageContentSource<T> = ReturnType<typeof createPageContent<T>>;

/** What one page shows, and the asking for it. */
export function createPageContent<T>(load: () => Promise<T>, checkRunning: () => Promise<boolean>) {
  const state = shallowRef<PageContentState<T>>({ status: 'loading' });
  /** Which ask still counts: only the newest answer is shown. */
  let latest = 0;

  /** Asks again. What is on screen stays until the answer takes its place. */
  async function update() {
    const own = (latest += 1);
    try {
      const content = await within(LOAD_TIMEOUT_MS, load());
      if (own === latest) state.value = { status: 'loaded', content };
    } catch (error) {
      console.error(error);
      // AC-14: "failed" is only for a running Velora. Otherwise the not-running screen takes
      // the page's place, and the page stays as it is until then.
      if ((await checkRunning()) && own === latest) state.value = { status: 'failed' };
    }
  }

  /** For opening the page: what is already held shows at once, otherwise the placeholders. */
  function show() {
    if (state.value.status !== 'loaded') state.value = { status: 'loading' };
    return update();
  }

  return { state: shallowReadonly(state), show, update };
}
