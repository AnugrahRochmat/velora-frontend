import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { LARGEST_FILE_BYTES } from '../src/config';
import { file, openImport, settle } from './import-app';

enableAutoUnmount(afterEach);

describe('importing', () => {
  it('sends the chosen files one at a time, in name order', async () => {
    const { velora, openPanel, choose } = await openImport();
    velora.settings.holdFiles = true;
    await openPanel();

    await choose(file('b.fit'), file('a.FIT'));
    expect(velora.sent).toEqual([]);
    velora.answerFile();
    await settle();
    velora.answerFile();
    await settle();

    expect(velora.found).toEqual([{ totalFiles: 2, folderCount: 0, firstName: 'a.FIT' }]);
    expect(velora.sent).toEqual([
      { name: 'a.FIT', nextName: 'b.fit', size: 1 },
      { name: 'b.fit', nextName: null, size: 1 },
    ]);
  });

  it('shows the progress, without a Stop import button, and moves focus to it', async () => {
    const { velora, panel, openPanel, choose, announced } = await openImport();
    velora.settings.holdFiles = true;
    await openPanel();
    panel().get<HTMLElement>('[data-drop-area] button').element.focus();

    await choose(file('a.fit'), file('b.fit'));

    const heading = panel().get('h2');
    expect(heading.text()).toBe('Reading 1 of 2 files');
    expect(document.activeElement).toBe(heading.element);
    expect(panel().text()).toContain('Now reading a.fit');
    expect(panel().text()).toContain('You can close this panel. The import keeps going.');
    expect(panel().text()).not.toContain('Stop import');
    const bar = panel().get('[role="progressbar"]');
    expect(bar.attributes('aria-valuetext')).toBe('1 of 2 files');
    expect(announced()).toBe('Import started');
  });

  it('carries on while the panel is closed and shows the result on the next open', async () => {
    const { velora, panel, openPanel, closePanel, choose } = await openImport();
    velora.settings.holdFiles = true;
    await openPanel();
    await choose(file('a.fit'));

    await closePanel();
    velora.answerFile();
    await settle();
    await openPanel();

    expect(panel().get('h2').text()).toBe('1 new ride is in.');
  });

  it('shows the progress again when reopened during the import', async () => {
    const { velora, panel, openPanel, closePanel, choose } = await openImport();
    velora.settings.holdFiles = true;
    await openPanel();
    await choose(file('a.fit'));

    await closePanel();
    await openPanel();

    expect(panel().get('h2').text()).toBe('Reading 1 of 1 file');
  });

  it('shows what was added, with ride names and the total', async () => {
    const { panel, openPanel, choose, announced } = await openImport();
    await openPanel();

    await choose(file('a.fit'), file('b.fit'));

    const heading = panel().get('h2');
    expect(heading.text()).toBe('2 new rides are in.');
    expect(document.activeElement).toBe(heading.element);
    expect(announced()).toBe('2 new rides are in.');
    expect(panel().text()).toContain('That brings you to 40 rides.');
    expect(panel().text()).toContain('Added');
    expect(panel().findAll('li')).toHaveLength(2);
    expect(panel().text()).not.toMatch(/Skipped|Not imported/);
  });

  it('forgets a result that was seen once the panel is closed', async () => {
    const { panel, openPanel, closePanel, choose } = await openImport();
    await openPanel();
    await choose(file('a.fit'));

    await closePanel();
    await openPanel();

    expect(panel().text()).toContain('Drop your .fit files here');
  });

  it('goes back to the drop area on "Import more", with focus on "Choose files"', async () => {
    const { panel, openPanel, choose, press } = await openImport();
    await openPanel();
    await choose(file('a.fit'));

    await press('Import more');

    expect(document.activeElement).toBe(panel().get('[data-drop-area] button').element);
  });

  it('opens Rides on "See your rides" and focuses its heading', async () => {
    const { isOpen, router, heading, openPanel, choose, press } = await openImport('/settings');
    await openPanel();
    await choose(file('a.fit'));

    await press('See your rides');

    expect(isOpen()).toBe(false);
    expect(router.currentRoute.value.path).toBe('/rides');
    expect(document.activeElement).toBe(heading().element);
  });

  it('reports a file that can’t be opened, and carries on', async () => {
    const { velora, panel, openPanel, choose } = await openImport();
    const unplugged = file('a.fit');
    unplugged.arrayBuffer = () => Promise.reject(new DOMException('gone', 'NotFoundError'));
    await openPanel();

    await choose(unplugged, file('b.fit'));

    expect(velora.notSent).toEqual([{ name: 'a.fit', reason: 'unreachable', nextName: 'b.fit' }]);
    expect(velora.sent.map(({ name }) => name)).toEqual(['b.fit']);
    expect(panel().get('h2').text()).toBe('1 ride added. 1 file didn’t work.');
  });

  it('reports a file that isn’t .fit and one over 50 MB without sending them', async () => {
    const { velora, openPanel, choose } = await openImport();
    const large = file('b.fit');
    Object.defineProperty(large, 'size', { value: LARGEST_FILE_BYTES + 1 });
    await openPanel();

    await choose(file('a.gpx'), large);

    expect(velora.notSent).toEqual([
      { name: 'a.gpx', reason: 'not_fit', nextName: 'b.fit' },
      { name: 'b.fit', reason: 'unreadable' },
    ]);
    expect(velora.sent).toEqual([]);
  });

  it('reports a file Velora refuses as too large, and carries on', async () => {
    const { velora, panel, openPanel, choose } = await openImport();
    velora.settings.refuseUploads = true;
    await openPanel();

    await choose(file('a.fit'));

    expect(velora.notSent).toEqual([{ name: 'a.fit', reason: 'unreadable' }]);
    expect(panel().get('h2').text()).toBe('No rides added. 1 file didn’t work.');
  });
});
