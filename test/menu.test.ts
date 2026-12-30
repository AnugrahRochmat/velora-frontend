import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { openVelora } from './app';

enableAutoUnmount(afterEach);

const MENU = ['Home', 'Rides', 'Records', 'Fitness', 'Trends', 'Zones', 'Settings'];

describe('the menu (AC-5)', () => {
  it.each(MENU)('on %s shows the icon, name, tagline and every item', async (page) => {
    const { app } = await openVelora(`/${page.toLowerCase()}`);

    expect(app.find('aside svg').exists()).toBe(true);
    expect(app.get('aside').text()).toContain('Velora');
    expect(app.get('aside').text()).toContain('Every ride moves you forward');
    expect(app.findAll('nav a').map((link) => link.text())).toEqual(MENU);
  });

  it('puts Rides and Records under Studio, and Fitness, Trends and Zones under Insights', async () => {
    const { app } = await openVelora('/rides');

    const groups = app.findAll('nav [role="group"]').map((group) => {
      const headingId = group.attributes('aria-labelledby') ?? '';
      return [app.get(`#${headingId}`).text(), group.findAll('a').map((link) => link.text())];
    });

    expect(groups).toEqual([
      ['Studio', ['Rides', 'Records']],
      ['Insights', ['Fitness', 'Trends', 'Zones']],
    ]);
  });

  it.each(MENU)('marks only %s as the current page when it is open', async (page) => {
    const { app } = await openVelora(`/${page.toLowerCase()}`);

    const current = app.findAll('nav a[aria-current="page"]');

    expect(current.map((link) => link.text())).toEqual([page]);
  });

  it.each(MENU)('links %s to its own address', async (page) => {
    const { menuLink } = await openVelora('/rides');

    expect(menuLink(page).attributes('href')).toBe(`/${page.toLowerCase()}`);
  });
});
