import { enableAutoUnmount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { aRide } from './a-ride';
import { file, openImport, settle } from './import-app';

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.restoreAllMocks();
});

type Opened = Awaited<ReturnType<typeof openImport>>;

const rows = ({ app }: Opened) => app.findAll('main tbody tr').length;

/** Rides with one ride, and three chosen files, the first one added and the second on its way. */
async function importingThree() {
  const opened = await openImport();
  opened.velora.settings.holdFiles = true;
  await opened.openPanel();
  await opened.choose(file('a.fit'), file('b.fit'), file('c.fit'));
  opened.velora.answerFile();
  await settle();
  return opened;
}

async function finish({ velora }: Opened) {
  for (let answer = 0; answer < 2; answer += 1) {
    velora.answerFile();
    await settle();
  }
}

describe('when this tab’s import ends, the list is asked for again (AC-12)', () => {
  it('after it finished', async () => {
    const opened = await importingThree();
    opened.velora.rides.push(aRide());
    expect(rows(opened)).toBe(0);

    await finish(opened);

    expect(rows(opened)).toBe(1);
  });

  it('after it was stopped', async () => {
    const opened = await importingThree();
    opened.velora.rides.push(aRide());

    await opened.press('Stop import');

    expect(rows(opened)).toBe(1);
  });

  it('after it failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const opened = await importingThree();
    opened.velora.rides.push(aRide());
    opened.velora.settings.failFilesFrom = 2;

    opened.velora.answerFile();
    await settle();

    expect(rows(opened)).toBe(1);
  });

  it('also with the panel closed', async () => {
    const opened = await importingThree();
    await opened.closePanel();
    opened.velora.rides.push(aRide());

    await finish(opened);

    expect(rows(opened)).toBe(1);
  });

  it('keeping the rows on screen until the answer is there', async () => {
    const opened = await importingThree();
    opened.velora.rides.push(aRide({ id: 1 }));
    await finish(opened);
    await opened.press('Import more');
    opened.velora.rides.push(aRide({ id: 2 }));
    opened.velora.holdRides();

    await opened.choose(file('d.fit'));
    opened.velora.answerFile();
    await settle();

    expect(rows(opened)).toBe(1);
    expect(opened.app.get('main').text()).not.toContain('Loading your rides');
    opened.velora.answerRides();
    await settle();
    expect(rows(opened)).toBe(2);
  });
});

describe('See your rides (AC-12)', () => {
  async function imported(address = '/rides') {
    const opened = await openImport(address);
    await opened.openPanel();
    await opened.choose(file('a.fit'));
    return opened;
  }

  it('asks for the list again when Rides is already open', async () => {
    const opened = await imported();
    // Added since the import ended, as by another tab.
    opened.velora.rides.push(aRide());
    expect(rows(opened)).toBe(0);

    await opened.press('See your rides');

    expect(rows(opened)).toBe(1);
  });

  it('opens Rides from another page with the list as it is now', async () => {
    const opened = await imported('/settings');
    opened.velora.rides.push(aRide());

    await opened.press('See your rides');

    expect(opened.heading().text()).toBe('Rides');
    expect(rows(opened)).toBe(1);
  });

  it('goes from no rides to the list', async () => {
    const opened = await openImport();
    expect(opened.app.get('main').text()).toContain('No rides yet.');
    await opened.openPanel();
    opened.velora.rides.push(aRide());

    await opened.choose(file('a.fit'));
    await opened.press('See your rides');

    expect(rows(opened)).toBe(1);
    expect(opened.app.get('main').text()).not.toContain('No rides yet.');
  });
});

describe('the list and the import panel (AC-2)', () => {
  it('write a ride sent as 22.5 the same way', async () => {
    const opened = await openImport();
    opened.velora.settings.addedDistanceKm = 22.5;
    opened.velora.rides.push(aRide({ distanceKm: 22.5 }));
    await opened.openPanel();

    await opened.choose(file('a.fit'));

    expect(opened.panel().text()).toContain('22.5 km');
    expect(opened.app.get('main tbody td.distance').text()).toBe('22.5 km');
  });
});
