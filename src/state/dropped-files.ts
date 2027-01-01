/** The files a person dropped or chose, and their bytes. */
import { LARGEST_FILE_BYTES } from '../config';
import type { FailureReason } from '../contract';
import { inPathOrder, isFitName, nameInFolder } from '../logic/found-files';

export interface PickedFile {
  /** With its subfolders, when it comes from a dropped folder. */
  name: string;
  /** Opened only when its turn comes, so that an unplugged computer shows per file. */
  open: () => Promise<File>;
}

export interface PickedFiles {
  folderCount: number;
  /** In the order they are sent. Looking through folders takes a while. */
  list: () => Promise<PickedFile[]>;
}

const pickedFile = (file: File): PickedFile => ({
  name: file.name,
  open: () => Promise.resolve(file),
});

const isDirectory = (entry: FileSystemEntry): entry is FileSystemDirectoryEntry =>
  entry.isDirectory;

const fileOfFolder = (entry: FileSystemFileEntry): PickedFile => ({
  name: nameInFolder(entry.fullPath),
  open: () =>
    new Promise((resolve, reject) => {
      entry.file(resolve, reject);
    }),
});

const nextEntries = (reader: FileSystemDirectoryReader) =>
  new Promise<FileSystemEntry[]>((resolve, reject) => {
    reader.readEntries(resolve, reject);
  });

/** The .fit files of a folder and its subfolders. Other files are ignored. */
async function filesIn(folder: FileSystemDirectoryEntry): Promise<PickedFile[]> {
  const reader = folder.createReader();
  const files: PickedFile[] = [];
  // A browser hands out at most 100 entries at a time, so it is asked until none are left.
  for (let batch = await nextEntries(reader); batch.length; batch = await nextEntries(reader)) {
    for (const entry of batch) {
      if (isDirectory(entry)) files.push(...(await filesIn(entry)));
      else if (isFitName(entry.name)) files.push(fileOfFolder(entry as FileSystemFileEntry));
    }
  }
  return files;
}

export function pickedFromList(chosen: Iterable<File>): PickedFiles {
  const files = inPathOrder(Array.from(chosen, pickedFile));
  return { folderCount: 0, list: () => Promise.resolve(files) };
}

/** To be called while the drop event is handled: the browser empties it afterwards. */
export function pickedFromDrop(data: DataTransfer): PickedFiles {
  const files: PickedFile[] = [];
  const folders: FileSystemDirectoryEntry[] = [];
  for (const item of data.items) {
    const entry = item.webkitGetAsEntry();
    if (entry && isDirectory(entry)) {
      folders.push(entry);
      continue;
    }
    const file = item.getAsFile();
    if (file) files.push(pickedFile(file));
  }
  const list = async () => {
    const inFolders = await Promise.all(folders.map(filesIn));
    return inPathOrder([...files, ...inFolders.flat()]);
  };
  return { folderCount: folders.length, list };
}

/** What is sent of a file: its bytes, or why there are none to send. */
export type FileContent =
  | { bytes: ArrayBuffer }
  | { reason: Extract<FailureReason, 'not_fit' | 'unreadable' | 'unreachable'> };

export async function contentOf({ name, open }: PickedFile): Promise<FileContent> {
  if (!isFitName(name)) return { reason: 'not_fit' };
  try {
    const file = await open();
    if (file.size > LARGEST_FILE_BYTES) return { reason: 'unreadable' };
    return { bytes: await file.arrayBuffer() };
  } catch (error) {
    console.warn('A file could not be opened.', error);
    return { reason: 'unreachable' };
  }
}
