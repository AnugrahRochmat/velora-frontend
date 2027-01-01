import { flushPromises, type DOMWrapper } from '@vue/test-utils';
import { openVelora } from './app';
import { dataTransfer, drag, type FakeFolder } from './drag';
import { fakeImportVelora } from './import-velora';

export const file = (name: string, content = 'x') => new File([content], name);

/** Reading a file takes a turn of its own, which flushing promises does not cover. */
export const settle = async () => {
  for (let turn = 0; turn < 5; turn += 1) {
    // Not a timeout: tests that fake those still settle.
    await new Promise((resolve) => setImmediate(resolve));
    await flushPromises();
  }
};

/** Velora, opened, with what a person does with the Import rides panel. */
export async function openImport(address = '/rides') {
  const velora = fakeImportVelora();
  const opened = await openVelora(address, { velora });
  const panel = (): Omit<DOMWrapper<HTMLDialogElement>, 'exists'> => opened.app.get('dialog');
  const isOpen = () => panel().element.open;
  const button = (name: string): DOMWrapper<HTMLButtonElement> => {
    const found = opened.app.findAll('button').find((candidate) => candidate.text() === name);
    if (!found) throw new Error(`No button "${name}"`);
    return found;
  };
  const press = async (name: string) => {
    const pressed = button(name);
    pressed.element.focus();
    await pressed.trigger('click');
    await settle();
  };
  const openPanel = () => press('Import rides');
  const closePanel = async () => {
    await panel().get('[aria-label="Close import"]').trigger('click');
    await settle();
  };
  const choose = async (...files: File[]) => {
    const input = panel().get<HTMLInputElement>('input[type="file"]');
    Object.defineProperty(input.element, 'files', { value: files, configurable: true });
    await input.trigger('change');
    await settle();
  };
  const dropOn = async (target: Element, files: File[], folders: FakeFolder[] = []) => {
    drag('drop', target, dataTransfer(files, folders));
    await settle();
  };
  const announced = () => panel().get('[data-announcement]').text();
  const dropArea = (): Element => panel().get('[data-drop-area]').element;
  return {
    ...opened,
    velora,
    panel,
    isOpen,
    press,
    openPanel,
    closePanel,
    choose,
    dropOn,
    announced,
    dropArea,
  };
}
