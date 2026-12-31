import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { file, openImport, settle } from './import-app';

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.restoreAllMocks();
});

describe('when an import goes wrong', () => {
  const COULDNT_START = 'The import couldn’t start.';

  it.each([409, 500])('says it couldn’t start when Velora answers %i', async (status) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { velora, panel, openPanel, choose } = await openImport();
    velora.settings.startStatus = status;
    await openPanel();

    await choose(file('a.fit'));

    const notice = panel().get('[role="alert"]');
    expect(notice.text()).toContain(COULDNT_START);
    expect(notice.text()).toContain(
      'Something went wrong. Your rides are safe on this computer. Try again.',
    );
    expect(panel().text()).toContain('Drop your .fit files here');
  });

  it('stops sending when a file request fails, and leaves the progress', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { velora, panel, openPanel, choose } = await openImport();
    velora.settings.failFilesFrom = 1;
    await openPanel();

    await choose(file('a.fit'), file('b.fit'));

    expect(velora.sent).toHaveLength(1);
    expect(panel().get('[role="alert"]').text()).toContain(COULDNT_START);
  });

  it('shows the rides already added when a later file request fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { velora, panel, openPanel, choose } = await openImport();
    velora.settings.failFilesFrom = 2;
    await openPanel();

    await choose(file('a.fit'), file('b.fit'), file('c.fit'));

    expect(velora.sent).toHaveLength(2);
    expect(panel().get('h2').text()).toBe('1 new ride is in.');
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
