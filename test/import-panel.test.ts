import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { openImport, settle } from './import-app';

enableAutoUnmount(afterEach);

describe('the Import rides button (AC-1)', () => {
  it.each(['/home', '/rides', '/records', '/fitness', '/trends', '/zones', '/settings'])(
    'is on %s and opens the panel with focus on its heading',
    async (address) => {
      const { isOpen, openPanel, panel } = await openImport(address);
      expect(isOpen()).toBe(false);

      await openPanel();

      expect(isOpen()).toBe(true);
      expect(document.activeElement).toBe(panel().get('h1').element);
      expect(panel().get('h1').text()).toBe('Import rides');
    },
  );

  it('closes with "Close import" and gives the focus back', async () => {
    const { app, isOpen, openPanel, closePanel } = await openImport();
    await openPanel();

    await closePanel();

    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(app.get('main button').element);
  });

  it('closes on a click on the dimmed page, not on one inside', async () => {
    const { isOpen, openPanel, panel } = await openImport();
    await openPanel();

    await panel().get('h1').trigger('mousedown');
    await panel().get('h1').trigger('click');
    expect(isOpen()).toBe(true);

    await panel().trigger('mousedown');
    await panel().trigger('click');
    expect(isOpen()).toBe(false);
  });

  it('closes on Esc', async () => {
    const { isOpen, openPanel, panel } = await openImport();
    await openPanel();

    await panel().trigger('cancel');

    expect(isOpen()).toBe(false);
  });

  it('stays open when the browser reports an earlier closing late', async () => {
    const { isOpen, openPanel, panel } = await openImport();
    await openPanel();

    await panel().trigger('close');

    expect(isOpen()).toBe(true);
  });

  it('closes when the page changes', async () => {
    const { isOpen, openPanel, router } = await openImport();
    await openPanel();

    await router.push('/settings');
    await settle();

    expect(isOpen()).toBe(false);
  });
});

describe('the drop area', () => {
  it('has the texts of the design', async () => {
    const { panel, openPanel } = await openImport();

    await openPanel();

    const text = panel().text();
    expect(text).toContain('Drop your .fit files here');
    expect(text).toContain('One or many. They’re in the activities folder on your iGPSport.');
    expect(text).toContain(
      'Rides already in Velora are skipped, so you can drop the whole folder every time. Files stay on this computer.',
    );
    expect(panel().get('input[type="file"]').attributes('accept')).toBe('.fit');
  });
});
