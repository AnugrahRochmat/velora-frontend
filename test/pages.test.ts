import { enableAutoUnmount, flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { openVelora } from './app';

enableAutoUnmount(afterEach);

const NOT_READY = ['Home', 'Records', 'Fitness', 'Trends', 'Zones'];

describe('a page that is not built (AC-15)', () => {
  it.each(NOT_READY)(
    '%s shows its name, Import rides and that it is not ready, and nothing else',
    async (page) => {
      const { app } = await openVelora(`/${page.toLowerCase()}`);

      // Boxes and the drawing of the icon hold no content of their own.
      const content = app
        .findAll('main *:not(div, svg, path, span)')
        .map((part) => [part.element.tagName, part.text()]);
      expect(content).toEqual([
        ['H1', page],
        ['BUTTON', 'Import rides'],
        ['P', 'This page isn’t ready yet.'],
      ]);
    },
  );
});

describe('Settings', () => {
  it('shows the theme choice only', async () => {
    const { app } = await openVelora('/settings');

    const content = app.findAll('main :is(h1, h2, p, button)').map((part) => part.text());
    expect(content).toEqual([
      'Settings',
      'Import rides',
      'Theme',
      'System follows your computer’s light or dark setting.',
      'System',
      'Light',
      'Dark',
    ]);
  });
});

describe('addresses (AC-6)', () => {
  it.each([
    '/',
    '/nothing-here',
    '/abc.def',
    '/index.html',
    '/rides/abc',
    '/rides/-5',
    '/rides/1.5',
  ])('%s opens Rides', async (address) => {
    const { router, heading } = await openVelora(address);

    expect(router.currentRoute.value.path).toBe('/rides');
    expect(heading().text()).toBe('Rides');
  });

  it('keeps the page when its address is opened again, as a reload does', async () => {
    const { heading } = await openVelora('/zones');

    expect(heading().text()).toBe('Zones');
  });

  it('returns to the previous page on Back', async () => {
    const { router, heading, choose } = await openVelora('/rides');
    await choose('Trends');
    await choose('Settings');

    router.back();
    await flushPromises();

    expect(heading().text()).toBe('Trends');
  });

  it('does not keep an unknown address as a step to go Back to', async () => {
    const { router, heading } = await openVelora('/fitness');
    await router.push('/nothing-here');

    router.back();
    await flushPromises();

    expect(heading().text()).toBe('Fitness');
  });
});

describe('the browser tab', () => {
  it('is named after the page, and follows the menu', async () => {
    const { choose } = await openVelora('/rides');
    expect(document.title).toBe('Rides · Velora');

    await choose('Settings');

    expect(document.title).toBe('Settings · Velora');
  });
});
