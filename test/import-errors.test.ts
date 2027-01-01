import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { file, openImport, settle } from './import-app';

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.restoreAllMocks();
});

describe('when an import goes wrong', () => {
  const COULDNT_START = 'The import couldn’t start.';

  const expectCouldNotStart = (notice: string) => {
    expect(notice).toContain(COULDNT_START);
    expect(notice).toContain(
      'Something went wrong. Your rides are safe on this computer. Try again.',
    );
  };

  it('says it couldn’t start when Velora fails to start it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { velora, panel, openPanel, choose } = await openImport();
    velora.settings.startStatus = 500;
    await openPanel();

    await choose(file('a.fit'));

    expectCouldNotStart(panel().get('[role="alert"]').text());
    expect(panel().text()).toContain('Drop your .fit files here');
  });

  it('says so on the next opening, and only then, when the panel was closed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { velora, panel, openPanel, closePanel, choose } = await openImport();
    velora.settings.holdStart = true;
    velora.settings.startStatus = 500;
    await openPanel();
    await choose(file('a.fit'));
    await closePanel();
    velora.answerFile();
    await settle();

    await openPanel();

    expectCouldNotStart(panel().get('[role="alert"]').text());
    expect(panel().text()).toContain('Drop your .fit files here');

    await closePanel();
    await openPanel();

    expect(panel().find('[role="alert"]').exists()).toBe(false);
  });

  it('says it couldn’t start when Velora can’t say what there is to show', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { velora, panel, openPanel } = await openImport();
    velora.settings.currentStatus = 500;

    await openPanel();

    expectCouldNotStart(panel().get('[role="alert"]').text());
    expect(panel().text()).toContain('Drop your .fit files here');
  });

  it('closes the panel and forgets the import when Velora stops', async () => {
    const { velora, isOpen, openPanel, choose, heading } = await openImport();
    velora.settings.holdFiles = true;
    await openPanel();
    await choose(file('a.fit'), file('b.fit'));

    velora.stop();
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();

    expect(isOpen()).toBe(false);
    expect(heading().text()).toBe('Velora has stopped.');
    expect(document.activeElement).toBe(heading().element);
    velora.answerFile();
    await settle();
    expect(velora.sent).toHaveLength(1);
  });
});
