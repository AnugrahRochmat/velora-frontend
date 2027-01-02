import { describe, expect, it, vi } from 'vitest';
import { createPageContent } from '../src/state/page-content';

const running = () => Promise.resolve(true);

/** Loads that the test answers, in any order. */
function heldLoads() {
  const answers: ((content: string) => void)[] = [];
  const failures: (() => void)[] = [];
  const load = () =>
    new Promise<string>((resolve, reject) => {
      answers.push(resolve);
      failures.push(() => {
        reject(new Error('made-up failure'));
      });
    });
  return { load, answers, failures };
}

describe('content that is asked for again', () => {
  it('keeps only the answer to the newest ask, also when an older one comes later', async () => {
    const { load, answers } = heldLoads();
    const { state, update } = createPageContent(load, running);

    const first = update();
    const second = update();
    answers[1]?.('new');
    answers[0]?.('old');
    await Promise.all([first, second]);

    expect(state.value).toEqual({ status: 'loaded', content: 'new' });
  });

  it('ignores the failure of an older ask', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { load, answers, failures } = heldLoads();
    const { state, update } = createPageContent(load, running);

    const first = update();
    const second = update();
    answers[1]?.('new');
    await second;
    failures[0]?.();
    await first;

    expect(state.value).toEqual({ status: 'loaded', content: 'new' });
  });
});
