/** What a browser hands over on a drag: the test tool cannot make folders itself. */
export function dataTransfer(files: File[], folders: string[] = [], types = ['Files']) {
  const item = (file: File | null, isDirectory: boolean) => ({
    kind: 'file',
    getAsFile: () => file,
    webkitGetAsEntry: () => ({ isDirectory }),
  });
  const items = [
    ...files.map((file) => item(file, false)),
    ...folders.map((name) => item(new File([], name), true)),
  ];
  return { types, items, dropEffect: 'copy' } as unknown as DataTransfer;
}

/** Fires a drag event as the browser does: on the element, bubbling up to the window. */
export function drag(type: string, target: Element, data: DataTransfer) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: data });
  target.dispatchEvent(event);
  return event;
}
