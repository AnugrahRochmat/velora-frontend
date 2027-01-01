import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { anImport } from './an-import';
import { file, openImport } from './import-app';

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.restoreAllMocks();
});

/** The panel opened on an import that ended while it was closed (AC-4). */
async function openOnResult(changes: Parameters<typeof anImport>[0]) {
  const opened = await openImport();
  opened.velora.holds(anImport({ status: 'finished', totalFiles: 3, ...changes }));
  await opened.openPanel();
  return opened;
}

const mixed = {
  addedCount: 1,
  newestAdded: [{ startedAt: '2020-01-01T06:00:00Z', distanceKm: 20 }],
  skipped: { duplicates: 1, tooShort: 0 },
  failed: [{ name: 'old/b.fit', reason: 'no_ride' as const }],
};

describe('the result of an import with files left out', () => {
  it('shows the counts in order and what went wrong', async () => {
    const { panel } = await openOnResult(mixed);

    const rows = panel().findAll('[data-count-row] strong');
    expect(rows.map((row) => row.text())).toEqual(['Added', 'Skipped', 'Not imported']);
    expect(panel().text()).toContain('Already in Velora');
    expect(panel().get('h3').text()).toBe('What went wrong');
    expect(panel().text()).toContain('old/b.fit');
    expect(panel().text()).toContain('This file has no ride in it.');
  });

  it('opens the file picker on "Choose files again" and imports what is chosen', async () => {
    const { velora, panel, press, choose } = await openOnResult(mixed);
    const picker = vi.spyOn(HTMLInputElement.prototype, 'click');

    await press('Choose files again');

    expect(picker).toHaveBeenCalledOnce();
    // Nothing is chosen yet, so the result stays.
    expect(panel().get('h2').text()).toBe('1 ride added. 1 file didn’t work.');

    await choose(file('c.fit'));

    expect(velora.sent.map(({ name }) => name)).toEqual(['c.fit']);
  });

  it('closes on "Close", and shows the drop area on the next opening', async () => {
    const { panel, isOpen, press, openPanel } = await openOnResult(mixed);

    await press('Close');
    expect(isOpen()).toBe(false);
    await openPanel();

    expect(panel().text()).toContain('Drop your .fit files here');
  });

  it('shows "Nothing new" when reopened, and goes to the drop area on "Import more"', async () => {
    const { panel, press } = await openOnResult({ skipped: { duplicates: 3, tooShort: 0 } });

    expect(panel().get('h2').text()).toBe('Nothing new this time.');
    await press('Import more');

    expect(panel().text()).toContain('Drop your .fit files here');
  });
});
