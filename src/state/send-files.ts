/** Sends what was picked to a started import, one file at a time. */
import { reportFileNotSent, reportFoundFiles, sendFile } from '../api/imports';
import { RefusedRequest } from '../api/refused-request';
import { contentOf, type PickedFile, type PickedFiles } from './dropped-files';

interface Names {
  name: string;
  /** Left out for the last file, which ends the import. */
  nextName?: string;
}

const isTooLarge = (error: unknown) => error instanceof RefusedRequest && error.status === 413;

async function sendOne(id: string, names: Names, file: PickedFile) {
  const content = await contentOf(file);
  if ('reason' in content) return reportFileNotSent(id, { ...names, reason: content.reason });
  try {
    return await sendFile(id, names, content.bytes);
  } catch (error) {
    if (!isTooLarge(error)) throw error;
    return reportFileNotSent(id, { ...names, reason: 'unreadable' });
  }
}

/** Every report of a started import, from its listing to its end. */
export async function* sendFiles(id: string, { list, folderCount }: PickedFiles) {
  const files = await list();
  const found = { totalFiles: files.length, folderCount, firstName: files[0]?.name };
  yield await reportFoundFiles(id, found);
  for (const [index, file] of files.entries()) {
    yield await sendOne(id, { name: file.name, nextName: files[index + 1]?.name }, file);
  }
}
