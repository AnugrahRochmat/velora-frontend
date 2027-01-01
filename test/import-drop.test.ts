import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dataTransfer, drag, folder } from './drag';
import { file, openImport, settle } from './import-app';

enableAutoUnmount(afterEach);

describe('dropping files', () => {
  it('imports files dropped on the drop area', async () => {
    const { velora, panel, openPanel, dropOn, dropArea } = await openImport();
    await openPanel();

    await dropOn(dropArea(), [file('a.fit')]);

    expect(velora.sent).toHaveLength(1);
    expect(panel().get('h2').text()).toBe('1 new ride is in.');
  });

  it('imports the .fit files of a dropped folder and its subfolders, in path order', async () => {
    const { velora, openPanel, dropOn, dropArea } = await openImport();
    await openPanel();
    const old = folder('old', file('c.FIT'), file('notes.txt'));

    await dropOn(dropArea(), [], [folder('activities', file('z.fit'), old, file('a.fit'))]);

    expect(velora.found).toEqual([{ totalFiles: 3, folderCount: 1, firstName: 'a.fit' }]);
    expect(velora.sent.map(({ name }) => name)).toEqual(['a.fit', 'old/c.FIT', 'z.fit']);
    expect(velora.notSent).toEqual([]);
  });

  it('takes more than the 100 files a browser hands out at a time', async () => {
    const { velora, openPanel, dropOn, dropArea } = await openImport();
    await openPanel();
    const files = Array.from({ length: 205 }, (_, index) => file(`${String(1000 + index)}.fit`));

    await dropOn(dropArea(), [], [folder('activities', ...files)]);
    await vi.waitFor(() => {
      expect(velora.sent).toHaveLength(205);
    });
  });

  it('says no .fit files were found in a folder without any', async () => {
    const { velora, panel, openPanel, dropOn, dropArea } = await openImport();
    await openPanel();

    await dropOn(dropArea(), [], [folder('photos', file('a.jpg'))]);

    expect(velora.found).toEqual([{ totalFiles: 0, folderCount: 1 }]);
    expect(panel().get('h2').text()).toBe('No .fit files found.');
  });

  it('lists a file of a folder that can no longer be opened as not reached', async () => {
    const { velora, openPanel, dropOn, dropArea } = await openImport();
    await openPanel();

    await dropOn(dropArea(), [], [folder('activities', { name: 'a.fit' }, file('b.fit'))]);

    expect(velora.notSent).toEqual([{ name: 'a.fit', reason: 'unreachable', nextName: 'b.fit' }]);
    expect(velora.sent.map(({ name }) => name)).toEqual(['b.fit']);
  });

  it('takes a file drag over the whole window, so the browser never opens the file', async () => {
    const { velora, app, openPanel, panel } = await openImport();
    await openPanel();
    const elsewhere = [app.get('main').element, panel().element, panel().get('h1').element];

    for (const target of elsewhere) {
      const data = dataTransfer([file('a.fit')]);
      expect(drag('dragover', target, data).defaultPrevented).toBe(true);
      expect(data.dropEffect).toBe('none');
      expect(drag('drop', target, data).defaultPrevented).toBe(true);
    }
    await settle();

    // Only the question the panel asked on opening.
    expect(velora.requests().map(([path]) => path)).toEqual(['/api/imports/current']);
  });

  it('accepts a drag over the drop area', async () => {
    const { openPanel, dropArea } = await openImport();
    await openPanel();
    const data = dataTransfer([file('a.fit')]);

    const over = drag('dragover', dropArea(), data);

    expect(over.defaultPrevented).toBe(true);
    expect(data.dropEffect).toBe('copy');
  });

  it('leaves a drag of something else alone', async () => {
    const { app, openPanel, dropArea } = await openImport();
    await openPanel();
    const text = dataTransfer([], [], ['text/plain']);

    expect(drag('dragover', app.get('main').element, text).defaultPrevented).toBe(false);
    expect(drag('dragover', dropArea(), text).defaultPrevented).toBe(false);
  });

  it('does nothing with a drop on the progress', async () => {
    const { velora, panel, openPanel, choose, dropOn } = await openImport();
    velora.settings.holdFiles = true;
    await openPanel();
    await choose(file('a.fit'));

    await dropOn(panel().get('h2').element, [file('b.fit')]);

    expect(velora.found).toHaveLength(1);
  });
});
