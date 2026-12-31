import { enableAutoUnmount, flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openVelora } from './app';
import { fakeVelora } from './velora';

enableAutoUnmount(afterEach);

const STOPPED = 'Velora has stopped.';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function wait(milliseconds: number) {
  await vi.advanceTimersByTimeAsync(milliseconds);
  await flushPromises();
}

async function open(address = '/rides') {
  const velora = fakeVelora();
  const opened = await openVelora(address, { velora });
  const tryAgain = () => opened.app.get<HTMLElement>('main button');
  const announced = () => opened.app.get('main [role="status"]').text();
  const stop = async () => {
    velora.stop();
    await wait(4000);
  };
  return { ...opened, velora, tryAgain, announced, stop };
}

describe('when Velora stops (AC-12)', () => {
  it('asks the backend every 4 seconds, without using a cached answer', async () => {
    const { velora } = await open();
    velora.fetch.mockClear();

    await wait(12_000);

    expect(velora.fetch).toHaveBeenCalledTimes(3);
    expect(velora.fetch.mock.calls[0]).toMatchObject(['/api/health', { cache: 'no-store' }]);
  });

  it('shows the message and how to start again, with the menu still there', async () => {
    const { app, heading, stop } = await open();

    await stop();

    expect(heading().text()).toBe(STOPPED);
    const page = app.get('main').text();
    expect(page).toContain(
      'This page is still open, but Velora isn’t running anymore. Your rides are safe on this computer.',
    );
    expect(page).toContain('Start it from the Velora folder: double-click Start Velora.');
    expect(page).toContain('Velora also checks again every few seconds.');
    expect(app.get('main [role="alert"]').text()).toBe(STOPPED);
    expect(app.findAll('nav a')).toHaveLength(7);
  });

  it.each(['/home', '/settings', '/zones'])('shows it on %s too', async (address) => {
    const { heading, router, stop } = await open(address);

    await stop();

    expect(heading().text()).toBe(STOPPED);
    expect(router.currentRoute.value.path).toBe(address);
  });

  it('counts a Velora that does not answer within 3 seconds as stopped', async () => {
    const { heading, velora } = await open();
    velora.hang();

    await wait(6999);
    expect(heading().text()).toBe('Rides');
    await wait(1);

    expect(heading().text()).toBe(STOPPED);
  });

  it('counts an answer that is not from Velora as stopped', async () => {
    const { heading, velora } = await open();
    velora.answerWith(200, { app: 'something else' });

    await wait(4000);

    expect(heading().text()).toBe(STOPPED);
  });

  it('keeps the message when a menu item is chosen, and marks that item', async () => {
    const { heading, choose, menuLink, router, stop } = await open();
    await stop();

    await choose('Zones');

    expect(heading().text()).toBe(STOPPED);
    expect(document.activeElement).toBe(heading().element);
    expect(menuLink('Zones').attributes('aria-current')).toBe('page');
    expect(router.currentRoute.value.path).toBe('/zones');
  });

  it('moves focus from the page to the heading', async () => {
    const { app, heading, stop } = await open('/settings');
    app.get<HTMLElement>('main button').element.focus();

    await stop();

    expect(document.activeElement).toBe(heading().element);
  });

  it('leaves focus in the menu', async () => {
    const { menuLink, stop } = await open();
    const zones = menuLink('Zones').element as HTMLElement;
    zones.focus();

    await stop();

    expect(document.activeElement).toBe(zones);
  });

  it.each([
    ['a narrow window', true, 1],
    ['a wide window', false, 0],
  ])('scrolls the heading into view only in %s', async (_window, isNarrow, times) => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: isNarrow } as MediaQueryList);
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
    const { stop } = await open();

    await stop();

    expect(scroll).toHaveBeenCalledTimes(times);
  });

  it('checks at once when the tab becomes visible again', async () => {
    const { heading, velora } = await open();
    velora.stop();

    document.dispatchEvent(new Event('visibilitychange'));
    await flushPromises();

    expect(heading().text()).toBe(STOPPED);
  });

  it('ignores the late answer of an older check', async () => {
    const { heading, velora } = await open();
    velora.hang();
    await wait(4000);
    velora.start();

    document.dispatchEvent(new Event('visibilitychange'));
    await wait(3000);

    expect(heading().text()).toBe('Rides');
  });

  it('stops asking once the app is closed', async () => {
    const { app, velora } = await open();
    app.unmount();
    velora.fetch.mockClear();

    await wait(20_000);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(velora.fetch).not.toHaveBeenCalled();
  });
});

describe('when Velora is back (AC-13)', () => {
  it('returns to the page of the current address, without a message', async () => {
    const { app, heading, choose, velora, stop } = await open('/rides');
    await stop();
    await choose('Settings');

    velora.start();
    await wait(4000);

    expect(heading().text()).toBe('Settings');
    expect(app.get('main').text()).not.toContain('Velora');
    expect(app.find('main [role="alert"]').exists()).toBe(false);
  });

  it('moves focus from the message to the page heading', async () => {
    const { heading, tryAgain, velora, stop } = await open();
    await stop();
    tryAgain().element.focus();

    velora.start();
    await wait(4000);

    expect(document.activeElement).toBe(heading().element);
    expect(heading().text()).toBe('Rides');
  });
});

describe('Try again', () => {
  it('shows "Checking…" for half a second, cannot be pressed twice and keeps focus', async () => {
    const { tryAgain, velora, stop } = await open();
    await stop();
    velora.fetch.mockClear();
    tryAgain().element.focus();

    await tryAgain().trigger('click');
    await tryAgain().trigger('click');
    await wait(499);

    expect(tryAgain().text()).toBe('Checking…');
    expect(tryAgain().attributes('aria-disabled')).toBe('true');
    expect(velora.fetch).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(tryAgain().element);
  });

  it('says "Still not running" when Velora is still stopped', async () => {
    const { tryAgain, announced, stop } = await open();
    await stop();
    expect(announced()).toBe('');
    tryAgain().element.focus();

    await tryAgain().trigger('click');
    await wait(500);

    expect(tryAgain().text()).toBe('Try again');
    expect(tryAgain().attributes('aria-disabled')).toBe('false');
    expect(announced()).toBe('Still not running');
    expect(document.activeElement).toBe(tryAgain().element);
  });

  it('says it again on the next press', async () => {
    const { tryAgain, announced, stop } = await open();
    await stop();
    await tryAgain().trigger('click');
    await wait(500);

    await tryAgain().trigger('click');
    expect(announced()).toBe('');
    await wait(500);

    expect(announced()).toBe('Still not running');
  });

  it('is not cut short by the check that runs by itself', async () => {
    const { tryAgain, velora, stop } = await open();
    await stop();
    await wait(3800);
    velora.fetch.mockClear();

    await tryAgain().trigger('click');
    await wait(400);

    expect(tryAgain().text()).toBe('Checking…');
    expect(velora.fetch).toHaveBeenCalledTimes(1);
  });

  it('brings the page back after half a second when Velora runs again', async () => {
    const { heading, tryAgain, velora, stop } = await open();
    await stop();
    velora.start();
    tryAgain().element.focus();

    await tryAgain().trigger('click');
    await wait(499);
    expect(heading().text()).toBe(STOPPED);
    await wait(1);

    expect(heading().text()).toBe('Rides');
    expect(document.activeElement).toBe(heading().element);
  });
});
