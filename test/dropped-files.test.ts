import { describe, expect, it } from 'vitest';
import { LARGEST_FILE_BYTES } from '../src/config';
import { contentOf, pickedFromDrop, pickedFromList } from '../src/state/dropped-files';
import { dataTransfer, folder } from './drag';

const file = (name: string, content = 'x') => new File([content], name);
const picked = (chosen: File) => ({ name: chosen.name, open: () => Promise.resolve(chosen) });
const namesOf = async (files: ReturnType<typeof pickedFromList>) =>
  (await files.list()).map(({ name }) => name);

describe('which files are imported', () => {
  it('takes chosen files in the order of their names', async () => {
    const chosen = pickedFromList([file('b.fit'), file('C.FIT'), file('a.fit')]);

    await expect(namesOf(chosen)).resolves.toEqual(['a.fit', 'b.fit', 'C.FIT']);
    expect(chosen.folderCount).toBe(0);
  });

  it('takes every file dropped by itself, and only .fit files from folders', async () => {
    const dropped = pickedFromDrop(
      dataTransfer(
        [file('x.gpx')],
        [folder('one', file('b.fit'), file('b.txt')), folder('two', folder('old', file('a.fit')))],
      ),
    );

    await expect(namesOf(dropped)).resolves.toEqual(['b.fit', 'old/a.fit', 'x.gpx']);
    expect(dropped.folderCount).toBe(2);
  });
});

describe('what is sent of a file', () => {
  it('is its bytes', async () => {
    const content = await contentOf(picked(file('a.FIT', 'abc')));

    expect(content).toHaveProperty('bytes.byteLength', 3);
  });

  it('is nothing for a file that isn’t .fit', async () => {
    await expect(contentOf(picked(file('a.gpx')))).resolves.toEqual({ reason: 'not_fit' });
  });

  it('is nothing for a file over 50 MB', async () => {
    const large = file('a.fit');
    Object.defineProperty(large, 'size', { value: LARGEST_FILE_BYTES + 1 });

    await expect(contentOf(picked(large))).resolves.toEqual({ reason: 'unreadable' });
  });

  it('is nothing for a file that can’t be read', async () => {
    const unplugged = file('a.fit');
    unplugged.arrayBuffer = () => Promise.reject(new DOMException('gone', 'NotFoundError'));

    await expect(contentOf(picked(unplugged))).resolves.toEqual({ reason: 'unreachable' });
  });
});
