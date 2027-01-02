import { enableAutoUnmount, flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, inject } from 'vue';
import PageContent from '../src/components/PageContent.vue';
import PageHeading from '../src/components/PageHeading.vue';
import { createPageContent } from '../src/state/page-content';
import { CHECK_RUNNING } from '../src/state/running';
import { openVelora } from './app';
import { fakeVelora } from './velora';

enableAutoUnmount(afterEach);

beforeEach(() => {
  vi.useFakeTimers();
  // The details of a failed load go to the console; kept out of the test output.
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function wait(milliseconds: number) {
  await vi.advanceTimersByTimeAsync(milliseconds);
  await flushPromises();
}

/** Opens a made-up page whose load the test answers, as a real page would do with its own. */
async function open(load: () => Promise<string>) {
  const velora = fakeVelora();
  const component = defineComponent(() => {
    const checkRunning = inject(CHECK_RUNNING);
    if (!checkRunning) throw new Error('The made-up page only works inside the app.');
    const source = createPageContent(load, checkRunning);
    return () => [
      h(PageHeading, { text: 'Rides' }),
      h(
        PageContent,
        { source, loadingText: 'Loading your rides' },
        { default: ({ content }: { content: unknown }) => h('p', String(content)) },
      ),
    ];
  });
  const opened = await openVelora('/made-up', {
    velora,
    extraRoute: { path: '/made-up', component },
  });
  const page = () => opened.app.get('main').text();
  const tryAgain = () => opened.app.get('main button');
  return { ...opened, velora, page, tryAgain };
}

const never = () => new Promise<string>(() => undefined);
const fails = () => Promise.reject(new Error('made-up failure'));

const LOAD_FAILED = 'This page couldn’t load.';

describe('loading (AC-11)', () => {
  it('shows the heading, the loading text and placeholders, and no numbers', async () => {
    const { app, heading, page } = await open(never);

    expect(heading().text()).toBe('Rides');
    expect(app.get('main [role="status"]').text()).toBe('Loading your rides');
    expect(app.findAll('main [role="status"] [aria-hidden="true"] > *')).toHaveLength(4);
    expect(page()).not.toMatch(/\d|no data/i);
  });

  it('shows the content once it is there, and no placeholders', async () => {
    const { app, page } = await open(() => Promise.resolve('Made-up content'));

    expect(page()).toContain('Made-up content');
    expect(app.find('main [role="status"]').exists()).toBe(false);
  });
});

describe('a load that fails while Velora runs (AC-14)', () => {
  it('says so under the heading, with the menu still there', async () => {
    const { app, heading, page } = await open(fails);

    expect(heading().text()).toBe('Rides');
    expect(app.get('main [role="alert"]').text()).toContain(LOAD_FAILED);
    expect(page()).toContain(
      'Velora is running, but something went wrong while getting this page. Your rides are safe on this computer.',
    );
    expect(page()).toContain(
      'If it keeps happening, close the Velora window and double-click Start Velora again.',
    );
    expect(app.findAll('nav a')).toHaveLength(7);
  });

  it('counts a load with no answer after 30 seconds as failed', async () => {
    const { page } = await open(never);

    await wait(29_999);
    expect(page()).toContain('Loading your rides');
    await wait(1);

    expect(page()).toContain(LOAD_FAILED);
  });

  it('keeps the message when the load answers after all', async () => {
    let answer: (content: string) => void = () => undefined;
    const { page } = await open(() => new Promise((resolve) => (answer = resolve)));
    await wait(30_000);

    answer('Made-up content');
    await flushPromises();

    expect(page()).toContain(LOAD_FAILED);
    expect(page()).not.toContain('Made-up content');
  });

  it('loads again on "Try again", with focus on the heading', async () => {
    const load = vi.fn<() => Promise<string>>().mockImplementationOnce(fails);
    load.mockImplementationOnce(never);
    const { heading, page, tryAgain } = await open(load);

    await tryAgain().trigger('click');
    await flushPromises();

    expect(page()).toContain('Loading your rides');
    expect(page()).not.toContain(LOAD_FAILED);
    expect(document.activeElement).toBe(heading().element);
  });

  it.each([
    ['the content', () => Promise.resolve('Made-up content'), 'Made-up content'],
    ['the message again', fails, LOAD_FAILED],
  ])('shows %s after "Try again"', async (_outcome, second, shown) => {
    const load = vi.fn<() => Promise<string>>().mockImplementationOnce(fails);
    load.mockImplementationOnce(second);
    const { page, tryAgain } = await open(load);

    await tryAgain().trigger('click');
    await flushPromises();

    expect(load).toHaveBeenCalledTimes(2);
    expect(page()).toContain(shown);
  });
});

describe('a load that fails because Velora stopped (AC-12, AC-14)', () => {
  it('shows the not-running screen instead, without waiting for the next check', async () => {
    let fail: () => void = () => undefined;
    const { heading, page, velora } = await open(
      () =>
        new Promise((_, reject) => {
          fail = () => {
            reject(new Error('made-up failure'));
          };
        }),
    );
    velora.stop();

    fail();
    await flushPromises();

    expect(heading().text()).toBe('Velora has stopped.');
    expect(page()).not.toContain(LOAD_FAILED);
  });

  it('loads the content afresh when Velora is back', async () => {
    const load = vi.fn(() => Promise.resolve('Made-up content'));
    const { page, velora } = await open(load);
    velora.stop();
    await wait(4000);

    velora.start();
    await wait(4000);

    expect(load).toHaveBeenCalledTimes(2);
    expect(page()).toContain('Made-up content');
  });
});
