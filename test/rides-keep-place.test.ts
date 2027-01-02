import { enableAutoUnmount, flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aRide } from './a-ride';
import { file, openImport, settle } from './import-app';
import { rides } from './rides-app';

enableAutoUnmount(afterEach);

beforeEach(() => {
  vi.stubEnv('TZ', 'UTC');
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-22T12:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

/** A ride that the import adds: newer than all the others unless changed. */
const imported = (changes = {}) =>
  aRide({ id: 100, startedAt: '2026-11-22T08:00:00Z', distanceKm: 30, ...changes });

/** Rides open with saved rides, and an import under way with its panel closed. */
async function openImporting(saved = rides(30), { isPanelOpen = false } = {}) {
  const opened = await openImport('/rides');
  const { app, velora } = opened;
  velora.rides.push(...saved);
  /** Through the menu. */
  const goTo = async (page: string) => {
    await opened.menuLink(page).trigger('click');
    await flushPromises();
  };
  // Rides is asked for again on each opening.
  await goTo('Settings');
  await goTo('Rides');

  const main = () => app.get('main');
  const rows = () => app.findAll('tbody tr').length;
  const dates = () => app.findAll<HTMLAnchorElement>('tbody a');
  const control = (text: string) => {
    const found = app.findAll('main button').find((part) => part.text() === text);
    if (!found) throw new Error(`No button "${text}"`);
    return found.element as HTMLButtonElement;
  };
  const click = async (text: string) => {
    await main()
      .findAll('button')
      .find((part) => part.text() === text)
      ?.trigger('click');
  };
  const sortBy = async (name: string) => {
    await app.get(`button[aria-label="Sort by ${name}"]`).trigger('click');
  };
  const pressed = () => app.findAll('main [aria-pressed="true"]').map((part) => part.text());

  /** Starts an import of two files; `end` lets it finish or stops it. */
  async function startImporting() {
    velora.settings.holdFiles = true;
    await opened.openPanel();
    await opened.choose(file('a.fit'), file('b.fit'));
    if (!isPanelOpen) await opened.closePanel();
  }
  const finish = async () => {
    for (let answer = 0; answer < 2; answer += 1) {
      velora.answerFile();
      await settle();
    }
  };
  /** Without moving focus, as when the button is pressed with a pointer in some browsers. */
  const stop = async () => {
    await app
      .findAll('dialog button')
      .find((part) => part.text() === 'Stop import')
      ?.trigger('click');
    await settle();
    velora.answerFile();
    await settle();
  };
  return {
    ...opened,
    goTo,
    main,
    rows,
    dates,
    control,
    click,
    sortBy,
    pressed,
    startImporting,
    finish,
    stop,
  };
}

type Opened = Awaited<ReturnType<typeof openImporting>>;

const ENDINGS = [
  { ending: 'has finished', isPanelOpen: false, end: (opened: Opened) => opened.finish() },
  { ending: 'was stopped', isPanelOpen: true, end: (opened: Opened) => opened.stop() },
];

describe.each(ENDINGS)('after an import $ending (AC-12)', ({ isPanelOpen, end }) => {
  const open = async (saved = rides(30)) => {
    const opened = await openImporting(saved, { isPanelOpen });
    await opened.startImporting();
    return opened;
  };

  it('keeps sort, filters and the number of rows asked for', async () => {
    const opened = await open(rides(40));
    await opened.sortBy('distance');
    await opened.sortBy('distance');
    await opened.click('25–40 km');
    await opened.click('Over 50 m');
    await opened.click('Show more rides');
    opened.velora.rides.unshift(imported({ distanceKm: 25 }));

    await end(opened);

    expect(opened.pressed()).toEqual(['25–40 km', 'Over 50 m']);
    expect(opened.app.get('th[aria-sort="ascending"]').text()).toContain('Distance');
    expect(opened.rows()).toBe(17);
    expect(opened.main().text()).toContain('17 rides');
    expect(opened.main().text()).toContain('41 rides since October.');
  });

  it('keeps focus on the same ride, now a row further down', async () => {
    const opened = await open();
    const link = opened.dates()[3]?.element;
    link?.focus();
    opened.velora.rides.unshift(imported());

    await end(opened);

    expect(opened.dates()[4]?.element).toBe(link);
    expect(document.activeElement).toBe(link);
  });

  it('moves focus to the date now in that place when its ride leaves the rows shown', async () => {
    const opened = await open();
    opened.dates()[11]?.element.focus();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    opened.velora.rides.unshift(imported());

    await end(opened);

    expect(opened.rows()).toBe(12);
    expect(document.activeElement).toBe(opened.dates()[11]?.element);
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
  });

  it.each(['25–40 km', 'Show older rides'])('keeps focus on "%s"', async (text) => {
    const opened = await open();
    const button = opened.control(text);
    button.focus();
    opened.velora.rides.unshift(imported());

    await end(opened);

    expect(document.activeElement).toBe(button);
  });

  it('keeps focus on a sort heading', async () => {
    const opened = await open();
    const heading = opened.app.get<HTMLButtonElement>('button[aria-label="Sort by speed"]');
    heading.element.focus();
    opened.velora.rides.unshift(imported());

    await end(opened);

    expect(document.activeElement).toBe(heading.element);
  });

  it('moves focus to Distance "Any" when "Clear filters" goes away', async () => {
    const opened = await open(rides(3));
    await opened.click('Over 40 km');
    opened.control('Clear filters').focus();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    opened.velora.rides.unshift(imported({ distanceKm: 55 }));

    await end(opened);

    expect(opened.rows()).toBe(1);
    expect(document.activeElement).toBe(opened.control('Any'));
    expect(opened.pressed()).toEqual(['Over 40 km', 'Any']);
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
  });

  it('leaves focus on "Clear filters" while still nothing matches', async () => {
    const opened = await open(rides(3));
    await opened.click('Over 40 km');
    const button = opened.control('Clear filters');
    button.focus();
    opened.velora.rides.unshift(imported({ distanceKm: 30 }));

    await end(opened);

    expect(document.activeElement).toBe(button);
  });

  it('leaves focus that is outside the list where it is', async () => {
    const opened = await open(rides(3));
    await opened.click('Over 40 km');
    const importButton = opened.control('Import rides');
    importButton.focus();
    opened.velora.rides.unshift(imported({ distanceKm: 55 }));

    await end(opened);

    expect(opened.rows()).toBe(1);
    expect(document.activeElement).toBe(importButton);
  });
});

describe('the first import, from no rides (AC-13)', () => {
  it.each(ENDINGS)('shows the whole list once it $ending', async ({ isPanelOpen, end }) => {
    const opened = await openImporting([], { isPanelOpen });
    expect(opened.main().text()).toContain('No rides yet.');
    expect(opened.app.find('main table').exists()).toBe(false);
    expect(opened.app.find('main [role="group"]').exists()).toBe(false);
    await opened.startImporting();
    opened.velora.rides.push(imported());

    await end(opened);

    expect(opened.rows()).toBe(1);
    expect(opened.main().text()).toContain('1 ride since November.');
    expect(opened.pressed()).toEqual(['Any', 'Any']);
    expect(opened.main().text()).not.toContain('No rides yet.');
  });
});

describe('See your rides (AC-12)', () => {
  /** Sorted by distance, 25–40 km, 24 rows asked for, then an import that has finished. */
  async function arrangedAndImported() {
    const opened = await openImporting(rides(40), { isPanelOpen: true });
    await opened.sortBy('distance');
    await opened.click('25–40 km');
    await opened.click('Show more rides');
    await opened.startImporting();
    await opened.finish();
    return opened;
  }

  function expectDefaults(opened: Opened) {
    expect(opened.pressed()).toEqual(['Any', 'Any']);
    expect(opened.app.get('th[aria-sort="descending"]').text()).toContain('Ride');
    expect(opened.app.findAll('th[aria-sort]')).toHaveLength(1);
    expect(opened.rows()).toBe(12);
  }

  it('shows Rides with the defaults when it is already open', async () => {
    const opened = await arrangedAndImported();

    await opened.press('See your rides');

    expectDefaults(opened);
  });

  it('shows Rides with the defaults from another page', async () => {
    const opened = await arrangedAndImported();
    await opened.closePanel();
    await opened.goTo('Settings');
    await opened.openPanel();
    await opened.choose(file('c.fit'));
    opened.velora.answerFile();
    await settle();

    await opened.press('See your rides');

    expect(opened.heading().text()).toBe('Rides');
    expectDefaults(opened);
  });

  it('announces more rows again after starting over', async () => {
    const opened = await openImporting(rides(40), { isPanelOpen: true });
    const announcement = () => opened.app.get('main div.visually-hidden[role="status"]').text();
    await opened.click('Show older rides');
    await opened.startImporting();
    await opened.finish();

    await opened.press('See your rides');
    await flushPromises();

    expect(announcement()).toBe('');
  });
});
