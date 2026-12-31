/** The files a person dropped or chose, and their bytes. */
import { LARGEST_FILE_BYTES } from '../config';

export interface PickedFiles {
  /** In the order they are sent. */
  files: File[];
  /** How many folders were dropped. Their files are not listed yet (VEL-STO-7). */
  folderCount: number;
}

const inNameOrder = (files: File[]) =>
  [...files].sort((first, second) => first.name.localeCompare(second.name));

export function pickedFromList(files: Iterable<File>): PickedFiles {
  return { files: inNameOrder([...files]), folderCount: 0 };
}

/** To be called while the drop event is handled: the browser empties it afterwards. */
export function pickedFromDrop(data: DataTransfer): PickedFiles {
  const files: File[] = [];
  let folderCount = 0;
  for (const item of data.items) {
    if (item.webkitGetAsEntry()?.isDirectory) {
      folderCount += 1;
      continue;
    }
    const file = item.getAsFile();
    if (file) files.push(file);
  }
  return { files: inNameOrder(files), folderCount };
}

/**
 * No bytes for a file that is too large or cannot be opened: Velora then lists it as not imported,
 * and the import carries on.
 */
export async function readBytes(file: File): Promise<ArrayBuffer> {
  if (file.size > LARGEST_FILE_BYTES) return new ArrayBuffer(0);
  try {
    return await file.arrayBuffer();
  } catch (error) {
    console.warn('A file could not be opened.', error);
    return new ArrayBuffer(0);
  }
}
