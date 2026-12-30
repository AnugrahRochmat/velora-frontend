import { enableAutoUnmount, flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { openVelora } from './app';

enableAutoUnmount(afterEach);

describe('keyboard and focus', () => {
  it('offers "Skip to content" as the first thing Tab reaches', async () => {
    await openVelora('/rides');

    const first = document.body.querySelector('a[href], button, [tabindex="0"]');

    expect(first?.textContent).toBe('Skip to content');
  });

  it('moves focus to the heading on "Skip to content" without a new step for Back', async () => {
    const { app, router, heading } = await openVelora('/rides');
    const address = router.currentRoute.value.fullPath;

    await app.get('a[href="#content"]').trigger('click');
    await flushPromises();

    expect(document.activeElement).toBe(heading().element);
    expect(router.currentRoute.value.fullPath).toBe(address);
  });

  it('leaves focus alone when Velora opens', async () => {
    await openVelora('/rides');

    expect(document.activeElement).toBe(document.body);
  });

  it('moves focus to the new heading after a menu choice', async () => {
    const { heading, choose } = await openVelora('/rides');

    await choose('Zones');

    expect(heading().text()).toBe('Zones');
    expect(document.activeElement).toBe(heading().element);
  });

  it('moves focus to the heading when the current page is chosen again', async () => {
    const { heading, choose } = await openVelora('/rides');

    await choose('Rides');

    expect(document.activeElement).toBe(heading().element);
  });

  it('leaves focus and page alone when a menu item is opened in a new tab', async () => {
    const { router, menuLink } = await openVelora('/rides');

    await menuLink('Zones').trigger('click', { ctrlKey: true });
    await flushPromises();

    expect(router.currentRoute.value.path).toBe('/rides');
    expect(document.activeElement).toBe(document.body);
  });
});
