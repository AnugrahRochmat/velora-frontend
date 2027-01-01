import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { anImport } from './an-import';
import { file, openImport, settle } from './import-app';

enableAutoUnmount(afterEach);
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** One of the asks the panel makes every second. */
const nextAsk = async () => {
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
};

const another = (changes: Parameters<typeof anImport>[0] = {}) =>
  anImport({ id: 'other', totalFiles: 13, currentFileName: 'example-01.fit', ...changes });

const stopped = (addedCount: number) =>
  another({
    status: 'stopped',
    addedCount,
    currentFileName: null,
    newestAdded: Array.from({ length: addedCount }, () => ({
      startedAt: '2020-01-01T06:00:00Z',
      distanceKm: 20,
    })),
  });

const visibility = (state: DocumentVisibilityState) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('opening the panel (AC-4)', () => {
  it('says it is loading until Velora has answered', async () => {
    const { velora, panel, openPanel } = await openImport();
    velora.fetch.mockImplementationOnce(() => new Promise<never>(() => undefined));

    await openPanel();

    expect(panel().get('[role="status"].quiet').text()).toBe('Loading your import');
    expect(panel().text()).not.toContain('Drop your .fit files here');
  });

  it('shows the progress of another tab’s import and follows it', async () => {
    const { velora, panel, openPanel, announced } = await openImport();
    velora.holds(another());
    await openPanel();
    expect(panel().get('h2').text()).toBe('Reading 1 of 13 files');
    expect(announced()).toBe('');

    velora.holds(another({ filesRead: 7, currentFileName: 'example-08.fit' }));
    await nextAsk();

    expect(panel().get('h2').text()).toBe('Reading 8 of 13 files');
    expect(velora.connections).toEqual([]);
  });

  it('shows the stopped result once the import it follows is stopped', async () => {
    const { velora, panel, openPanel, announced } = await openImport();
    velora.holds(another());
    await openPanel();

    velora.holds(stopped(4));
    await nextAsk();

    expect(panel().get('h2').text()).toBe('Import stopped.');
    expect(panel().text()).toContain(
      '4 rides were added before it stopped. Drop the same files again to add the rest.',
    );
    expect(panel().findAll('li')).toHaveLength(4);
    expect(announced()).toBe('Import stopped.');
  });

  it('offers "Import more" and "Close" when a stopped import added nothing', async () => {
    const { velora, panel, isOpen, openPanel, press } = await openImport();
    velora.holds(stopped(0));
    await openPanel();
    expect(panel().text()).toContain('No rides were added. Drop the same files again to add them.');
    expect(panel().text()).not.toMatch(/Added|See your rides/);
    expect(panel().text()).toContain('Import more');

    await press('Close');

    expect(isOpen()).toBe(false);
  });

  it('shows the drop area when Velora no longer knows the import it follows', async () => {
    const { velora, panel, openPanel } = await openImport();
    velora.holds(another());
    await openPanel();

    velora.holds(undefined);
    await nextAsk();

    expect(panel().text()).toContain('Drop your .fit files here');
  });

  it('asks again after a failed ask', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { velora, panel, openPanel } = await openImport();
    velora.holds(another());
    await openPanel();

    velora.settings.currentStatus = 500;
    await nextAsk();
    velora.settings.currentStatus = 200;
    velora.holds(stopped(1));
    await nextAsk();

    expect(panel().get('h2').text()).toBe('Import stopped.');
  });

  it('stops asking while the panel is closed', async () => {
    const { velora, openPanel, closePanel } = await openImport();
    velora.holds(another());
    await openPanel();
    await closePanel();
    const asked = velora.requests().length;

    await nextAsk();

    expect(velora.requests()).toHaveLength(asked);
  });
});

describe('a result is shown once (AC-4)', () => {
  it('is marked seen when shown, and then the drop area is back', async () => {
    const { velora, panel, openPanel, closePanel } = await openImport();
    velora.holds(stopped(1));

    await openPanel();
    await closePanel();
    await openPanel();

    expect(velora.seenRequests()).toEqual([
      ['/api/imports/other/seen', { cache: 'no-store', method: 'POST' }],
    ]);
    expect(panel().text()).toContain('Drop your .fit files here');
  });

  it('is not marked seen in a hidden tab, until the tab is visible', async () => {
    const { velora, openPanel } = await openImport();
    visibility('hidden');
    velora.holds(stopped(1));
    await openPanel();
    expect(velora.seenRequests()).toEqual([]);

    visibility('visible');
    await settle();

    expect(velora.seenRequests()).toHaveLength(1);
  });

  it('is not marked seen when it arrives while the panel is closed', async () => {
    const { velora, openPanel, closePanel, choose } = await openImport();
    velora.settings.holdFiles = true;
    await openPanel();
    await choose(file('a.fit'));
    await closePanel();

    velora.answerFile();
    await settle();

    expect(velora.seenRequests()).toEqual([]);
  });
});

describe('the connection that shows the tab is here (AC-13)', () => {
  it('is open while this tab sends, and closed once the import ended', async () => {
    const { velora, openPanel, choose } = await openImport();
    velora.settings.holdFiles = true;
    await openPanel();

    await choose(file('a.fit'));
    expect(velora.connections).toEqual([
      { url: '/api/imports/made-up-id/connection', isOpen: true },
    ]);

    velora.answerFile();
    await settle();
    expect(velora.connections[0]?.isOpen).toBe(false);
  });

  it('is closed after a failure, and the import is stopped', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { velora, panel, openPanel, choose } = await openImport();
    velora.settings.failFilesFrom = 2;
    await openPanel();

    await choose(file('a.fit'), file('b.fit'), file('c.fit'));

    expect(velora.sent).toHaveLength(2);
    expect(velora.stopRequests()).toHaveLength(1);
    expect(velora.connections[0]?.isOpen).toBe(false);
    expect(panel().get('h2').text()).toBe('Import stopped.');
  });

  it('is closed when stopping fails too, and the import is followed until Velora ends it', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { velora, panel, openPanel, choose } = await openImport();
    velora.settings.failFilesFrom = 2;
    velora.settings.stopStatus = 500;
    await openPanel();

    await choose(file('a.fit'), file('b.fit'), file('c.fit'));
    expect(velora.sent).toHaveLength(2);
    expect(velora.connections[0]?.isOpen).toBe(false);
    expect(panel().get('h2').text()).toBe('Reading 2 of 3 files');

    velora.holds({ ...stopped(1), id: 'made-up-id' });
    await nextAsk();

    expect(panel().get('h2').text()).toBe('Import stopped.');
  });

  it('is closed when Velora stops', async () => {
    const { velora, openPanel, choose } = await openImport();
    velora.settings.holdFiles = true;
    await openPanel();
    await choose(file('a.fit'));

    velora.stop();
    document.dispatchEvent(new Event('visibilitychange'));
    await settle();

    expect(velora.connections[0]?.isOpen).toBe(false);
  });
});

describe('when another import is already running', () => {
  it('shows its progress and takes no files, without a "couldn’t start"', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { velora, panel, openPanel, choose } = await openImport();
    await openPanel();
    velora.settings.startStatus = 409;
    velora.holds(another({ filesRead: 2 }));

    await choose(file('a.fit'));

    expect(panel().get('h2').text()).toBe('Reading 3 of 13 files');
    expect(panel().text()).not.toContain('The import couldn’t start.');
    expect(velora.sent).toEqual([]);
    expect(velora.connections).toEqual([]);
  });
});
