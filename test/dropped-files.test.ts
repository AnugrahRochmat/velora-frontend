import { describe, expect, it } from 'vitest';
import { LARGEST_FILE_BYTES } from '../src/config';
import { pickedFromDrop, pickedFromList, readBytes } from '../src/state/dropped-files';
import { dataTransfer } from './drag';

const file = (name: string, content = 'x') => new File([content], name);

describe('which files are imported', () => {
  it('takes chosen files in the order of their names', () => {
    const picked = pickedFromList([file('b.fit'), file('C.FIT'), file('a.fit')]);

    expect(picked.files.map(({ name }) => name)).toEqual(['a.fit', 'b.fit', 'C.FIT']);
    expect(picked.folderCount).toBe(0);
  });

  it('takes dropped files, and only counts dropped folders', () => {
    const picked = pickedFromDrop(dataTransfer([file('a.fit')], ['activities']));

    expect(picked.files.map(({ name }) => name)).toEqual(['a.fit']);
    expect(picked.folderCount).toBe(1);
  });
});

describe('reading a file before it is sent', () => {
  it('gives its bytes', async () => {
    await expect(readBytes(file('a.fit', 'abc'))).resolves.toHaveProperty('byteLength', 3);
  });

  it('gives no bytes for a file over 50 MB', async () => {
    const large = file('a.fit');
    Object.defineProperty(large, 'size', { value: LARGEST_FILE_BYTES + 1 });

    await expect(readBytes(large)).resolves.toHaveProperty('byteLength', 0);
  });

  it('gives no bytes for a file that can’t be opened', async () => {
    const unplugged = file('a.fit');
    unplugged.arrayBuffer = () => Promise.reject(new DOMException('gone', 'NotFoundError'));

    await expect(readBytes(unplugged)).resolves.toHaveProperty('byteLength', 0);
  });
});
