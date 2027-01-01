import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { anImport } from './an-import';
import { dataTransfer, drag, folder } from './drag';
import { file, openImport, settle } from './import-app';

enableAutoUnmount(afterEach);

const LAYER = '[data-drop-layer]';

/** The panel showing a result, and places on it where files could be dropped. */
async function showingResult() {
  const opened = await openImport();
  await opened.openPanel();
  await opened.choose(file('first.fit'));
  const { panel } = opened;
  const places = () => ({
    surface: panel().get('[data-panel-surface]').element,
    title: panel().get('h1').element,
    heading: panel().get('h2').element,
  });
  const hold = async (target: Element, data = dataTransfer([file('a.fit')])) => {
    const event = drag('dragover', target, data);
    await settle();
    return event;
  };
  const leave = async (from: Element, to: Element | null) => {
    drag('dragleave', from, dataTransfer([file('a.fit')]), to);
    await settle();
  };
  return { ...opened, places, hold, leave };
}

describe('files held over a result (AC-2)', () => {
  it('lays "Drop your .fit files here" over the panel', async () => {
    const { panel, places, hold } = await showingResult();
    expect(panel().find(LAYER).exists()).toBe(false);
    const data = dataTransfer([file('a.fit')]);

    const over = await hold(places().title, data);

    expect(over.defaultPrevented).toBe(true);
    expect(data.dropEffect).toBe('copy');
    expect(panel().get(LAYER).text()).toBe('Drop your .fit files here');
    expect(panel().get(LAYER).find('button').exists()).toBe(false);
  });

  it('keeps it while the pointer moves over the content, and takes it away outside', async () => {
    const { panel, places, hold, leave } = await showingResult();
    await hold(places().title);

    await leave(places().title, places().heading);
    expect(panel().find(LAYER).exists()).toBe(true);

    await leave(places().heading, panel().element);
    expect(panel().find(LAYER).exists()).toBe(false);
  });

  it('refuses files over the dimmed page beside the panel', async () => {
    const { panel, hold } = await showingResult();
    const data = dataTransfer([file('a.fit')]);

    await hold(panel().element, data);

    expect(data.dropEffect).toBe('none');
    expect(panel().find(LAYER).exists()).toBe(false);
  });

  it('shows nothing for a drag of something else', async () => {
    const { panel, places, hold } = await showingResult();

    const over = await hold(places().title, dataTransfer([], [], ['text/plain']));

    expect(over.defaultPrevented).toBe(false);
    expect(panel().find(LAYER).exists()).toBe(false);
  });

  it('starts a new import on a drop, with the focus on its progress', async () => {
    const { velora, panel, places, hold, dropOn, announced } = await showingResult();
    velora.settings.holdFiles = true;
    await hold(places().title);
    panel().element.focus();

    await dropOn(places().title, [file('b.fit')]);

    expect(velora.sent.map(({ name }) => name)).toEqual(['first.fit']);
    expect(panel().find(LAYER).exists()).toBe(false);
    const heading = panel().get('h2');
    expect(heading.text()).toBe('Reading 1 of 1 file');
    expect(document.activeElement).toBe(heading.element);
    expect(announced()).toBe('Import started');
  });

  it('takes dropped folders too', async () => {
    const { velora, places, dropOn } = await showingResult();

    await dropOn(places().heading, [], [folder('activities', file('b.fit'))]);

    expect(velora.sent.map(({ name }) => name)).toEqual(['first.fit', 'b.fit']);
  });

  it.each([
    anImport({ status: 'stopped' }),
    anImport({ status: 'finished', totalFiles: 0, folderCount: 1 }),
  ])('takes a drop on a result shown again: $status, $totalFiles files', async (report) => {
    const { velora, panel, openPanel, dropOn } = await openImport();
    velora.holds(report);
    await openPanel();

    await dropOn(panel().get('h1').element, [file('b.fit')]);

    expect(velora.sent.map(({ name }) => name)).toEqual(['b.fit']);
  });

  it('shows no layer over the progress, and takes nothing there', async () => {
    const { velora, panel, openPanel, choose, dropOn } = await openImport();
    velora.settings.holdFiles = true;
    await openPanel();
    await choose(file('a.fit'));

    drag('dragover', panel().get('h1').element, dataTransfer([file('b.fit')]));
    await settle();
    expect(panel().find(LAYER).exists()).toBe(false);

    await dropOn(panel().get('h1').element, [file('b.fit')]);
    expect(velora.found).toHaveLength(1);
  });
});
