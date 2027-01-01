import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { anImport } from './an-import';
import { folder } from './drag';
import { file, openImport, settle } from './import-app';

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.restoreAllMocks();
});

const silenceErrors = () => vi.spyOn(console, 'error').mockImplementation(() => undefined);

/** Longer than the second between two questions about a followed import. */
const nextAsk = async () => {
  await vi.advanceTimersByTimeAsync(1000);
  await settle();
};

/** Three chosen files, the first one added and the second on its way. */
async function importingThree() {
  const opened = await openImport();
  opened.velora.settings.holdFiles = true;
  await opened.openPanel();
  await opened.choose(file('a.fit'), file('b.fit'), file('c.fit'));
  opened.velora.answerFile();
  await settle();
  return opened;
}

const otherTab = (changes: Parameters<typeof anImport>[0] = {}) =>
  anImport({ id: 'other', totalFiles: 13, currentFileName: 'example-01.fit', ...changes });

describe('Stop import (AC-5)', () => {
  it('stops, and says what was added and how many files were not read', async () => {
    const { velora, panel, press, announced } = await importingThree();

    await press('Stop import');

    const heading = panel().get('h2');
    expect(heading.text()).toBe('Import stopped.');
    expect(document.activeElement).toBe(heading.element);
    expect(announced()).toBe('Import stopped.');
    expect(panel().text()).toContain('1 ride was added before it stopped.');
    expect(panel().text()).toContain('2 files weren’t read.');
    expect(panel().text()).toContain('See your rides');
    expect(velora.connections[0]?.isOpen).toBe(false);
  });

  it('asks Velora without a body and without a content type', async () => {
    const { velora, press } = await importingThree();

    await press('Stop import');

    expect(velora.stopRequests()).toEqual([
      ['/api/imports/made-up-id/stop', { cache: 'no-store', method: 'POST' }],
    ]);
  });

  it('sends no more files once it has stopped', async () => {
    const { velora, panel, press } = await importingThree();
    await press('Stop import');

    velora.answerFile();
    await settle();

    expect(velora.sent.map(({ name }) => name)).toEqual(['a.fit']);
    expect(panel().get('h2').text()).toBe('Import stopped.');
  });

  it('says "Stopping…" and takes no second press, keeping the focus', async () => {
    const { velora, panel, press } = await importingThree();
    velora.settings.holdStop = true;

    await press('Stop import');
    const button = document.activeElement;
    await press('Stopping…');

    expect(button?.textContent.trim()).toBe('Stopping…');
    expect(button?.getAttribute('aria-disabled')).toBe('true');
    expect(velora.stopRequests()).toHaveLength(1);

    velora.answerStop();
    await settle();

    expect(document.activeElement).toBe(panel().get('h2').element);
  });

  it('stops while still looking for files, with no numbers', async () => {
    const { velora, panel, press, openPanel, choose } = await openImport();
    velora.settings.holdFound = true;
    await openPanel();
    await choose(file('a.fit'));
    expect(panel().get('h2').text()).toBe('Looking for .fit files');

    await press('Stop import');
    velora.answerFile();
    await settle();

    expect(panel().get('h2').text()).toBe('Import stopped.');
    expect(panel().text()).toContain('No rides were added.');
    expect(panel().text()).not.toMatch(/read\.|Added|Skipped|Not imported/);
    expect(velora.sent).toEqual([]);
    expect(velora.stopRequests()).toHaveLength(1);
  });

  it('shows the normal result when the import finished first', async () => {
    const { velora, panel, press } = await importingThree();
    const newestAdded = [{ startedAt: '2020-01-01T06:00:00Z', distanceKm: 20 }];
    velora.holds(anImport({ status: 'finished', addedCount: 1, newestAdded, ridesInVelora: 39 }));

    await press('Stop import');

    expect(panel().get('h2').text()).toBe('1 new ride is in.');
  });

  it('stops another tab’s import and asks about it no more', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    const { velora, panel, press, openPanel } = await openImport();
    velora.holds(otherTab({ filesRead: 7 }));
    await openPanel();

    await press('Stop import');
    const asked = velora.requests().length;
    await nextAsk();

    expect(panel().get('h2').text()).toBe('Import stopped.');
    expect(panel().text()).toContain('6 files weren’t read.');
    expect(velora.requests()).toHaveLength(asked);
    vi.useRealTimers();
  });

  it('shows the stopped result in the sending tab when another tab stopped it', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    const errors = silenceErrors();
    const { velora, panel } = await importingThree();
    velora.holds(anImport({ status: 'stopped', totalFiles: 3, filesRead: 1 }));

    velora.answerFile();
    await settle();
    await nextAsk();

    expect(panel().get('h2').text()).toBe('Import stopped.');
    expect(velora.sent.map(({ name }) => name)).toEqual(['a.fit']);
    expect(velora.stopRequests()).toEqual([]);
    expect(errors).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});

describe('when Stop import can’t be done', () => {
  it('brings the button back without a message, and the import carries on', async () => {
    silenceErrors();
    const { velora, panel, press } = await importingThree();
    velora.settings.stopStatus = 500;

    await press('Stop import');

    expect(document.activeElement?.textContent.trim()).toBe('Stop import');
    expect(document.activeElement?.getAttribute('aria-disabled')).toBe('false');
    expect(panel().find('[role="alert"]').exists()).toBe(false);

    velora.answerFile();
    await settle();
    velora.answerFile();
    await settle();

    expect(velora.sent.map(({ name }) => name)).toEqual(['a.fit', 'b.fit', 'c.fit']);
    expect(panel().get('h2').text()).toBe('3 new rides are in.');
  });

  it('can be pressed again', async () => {
    silenceErrors();
    const { velora, panel, press } = await importingThree();
    velora.settings.stopStatus = 500;
    await press('Stop import');
    velora.settings.stopStatus = 200;

    await press('Stop import');

    expect(panel().get('h2').text()).toBe('Import stopped.');
  });

  it('shows the result when the import had ended after all', async () => {
    silenceErrors();
    const { velora, panel, press } = await importingThree();
    velora.settings.stopStatus = 500;
    velora.holds(anImport({ status: 'stopped', totalFiles: 3, filesRead: 1 }));

    await press('Stop import');

    expect(panel().get('h2').text()).toBe('Import stopped.');
  });

  it('says Velora has stopped when it has', async () => {
    silenceErrors();
    const { velora, isOpen, press, heading } = await importingThree();
    velora.stop();

    await press('Stop import');

    expect(isOpen()).toBe(false);
    expect(heading().text()).toBe('Velora has stopped.');
  });
});

describe('when another tab is already importing', () => {
  const NOTICE = 'An import is already running.';

  /** A drop area or result left open, and then an import started elsewhere. */
  async function turnedAway() {
    const opened = await openImport();
    await opened.openPanel();
    opened.velora.settings.startStatus = 409;
    opened.velora.holds(otherTab({ filesRead: 7, currentFileName: 'example-08.fit' }));
    await opened.choose(file('a.fit'));
    return opened;
  }

  it('says so above the progress of that import', async () => {
    const { velora, panel, announced } = await turnedAway();

    const notice = panel().get('[role="alert"]').text();
    expect(notice).toContain(NOTICE);
    expect(notice).toContain('Those files weren’t added. Drop them again when this one is done.');
    expect(panel().get('h2').text()).toBe('Reading 8 of 13 files');
    expect(announced()).toBe('');
    expect(velora.sent).toEqual([]);
  });

  it('takes the notice away when that import ends', async () => {
    const { panel, press } = await turnedAway();

    await press('Stop import');

    expect(panel().get('h2').text()).toBe('Import stopped.');
    expect(panel().find('[role="alert"]').exists()).toBe(false);
  });

  it('takes the notice away when the panel is closed', async () => {
    const { panel, openPanel, closePanel } = await turnedAway();

    await closePanel();
    await openPanel();

    expect(panel().get('h2').text()).toBe('Reading 8 of 13 files');
    expect(panel().find('[role="alert"]').exists()).toBe(false);
  });

  it('shows the drop area on "Import more", and says so only once files are given', async () => {
    const { velora, panel, openPanel, choose, press } = await openImport();
    await openPanel();
    await choose(file('a.fit'));
    velora.settings.startStatus = 409;
    velora.holds(otherTab());

    await press('Import more');
    expect(panel().text()).toContain('Drop your .fit files here');
    expect(panel().find('[role="alert"]').exists()).toBe(false);

    await choose(file('b.fit'));
    expect(panel().get('[role="alert"]').text()).toContain(NOTICE);
  });
});

describe('when the sending tab can’t carry on', () => {
  it('stops the import when listing the files fails partway', async () => {
    silenceErrors();
    const { velora, panel, openPanel, dropOn, dropArea } = await openImport();
    await openPanel();
    const unplugged = { ...folder('activities'), isUnlistable: true };

    await dropOn(dropArea(), [], [unplugged]);

    expect(velora.stopRequests()).toHaveLength(1);
    expect(panel().get('h2').text()).toBe('Import stopped.');
    expect(velora.connections[0]?.isOpen).toBe(false);
  });
});
