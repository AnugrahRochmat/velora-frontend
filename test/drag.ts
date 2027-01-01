/** A file inside a made-up folder. Without a `file`, it can no longer be opened. */
export interface FakeFile {
  name: string;
  file?: File;
}

export interface FakeFolder {
  name: string;
  children: (FakeFile | FakeFolder)[];
  /** Its contents can't be listed, as on a computer unplugged halfway. */
  isUnlistable?: boolean;
}

export const folder = (
  name: string,
  ...children: (File | FakeFile | FakeFolder)[]
): FakeFolder => ({
  name,
  children: children.map((child) =>
    child instanceof File ? { name: child.name, file: child } : child,
  ),
});

function fileEntry({ name, file }: FakeFile, fullPath: string) {
  const open = (found: (file: File) => void, failed: (error: Error) => void) => {
    if (file) found(file);
    else failed(new DOMException('gone', 'NotFoundError'));
  };
  return { name, fullPath, isDirectory: false, file: open };
}

/** As a browser does, its reader hands out at most 100 entries at a time. */
function folderEntry({ name, children, isUnlistable }: FakeFolder, fullPath: string): object {
  const entries = children.map((child) => {
    const path = `${fullPath}/${child.name}`;
    return 'children' in child ? folderEntry(child, path) : fileEntry(child, path);
  });
  const createReader = () => {
    let next = 0;
    return {
      readEntries(found: (batch: object[]) => void, failed: (error: Error) => void) {
        if (isUnlistable) failed(new DOMException('gone', 'NotFoundError'));
        else found(entries.slice(next, (next += 100)));
      },
    };
  };
  return { name, fullPath, isDirectory: true, createReader };
}

/** What a browser hands over on a drag: the test tool cannot make folders itself. */
export function dataTransfer(files: File[], folders: FakeFolder[] = [], types = ['Files']) {
  const item = (file: File | null, entry: object) => ({
    kind: 'file',
    getAsFile: () => file,
    webkitGetAsEntry: () => entry,
  });
  const items = [
    ...files.map((file) => item(file, { isDirectory: false })),
    ...folders.map((dropped) => item(null, folderEntry(dropped, `/${dropped.name}`))),
  ];
  return { types, items, dropEffect: 'copy' } as unknown as DataTransfer;
}

/** Fires a drag event as the browser does: on the element, bubbling up to the window. */
export function drag(
  type: string,
  target: Element,
  data: DataTransfer,
  /** For `dragleave`: what the pointer moved on to. */
  to: Element | null = null,
) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: data });
  Object.defineProperty(event, 'relatedTarget', { value: to });
  target.dispatchEvent(event);
  return event;
}
