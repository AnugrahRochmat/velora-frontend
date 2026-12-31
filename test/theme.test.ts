import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { enableAutoUnmount, flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openVelora } from './app';

enableAutoUnmount(afterEach);

const indexHtml = readFileSync(join(import.meta.dirname, '..', 'index.html'), 'utf8');
const page = new DOMParser().parseFromString(indexHtml, 'text/html');
const themeScript = page.querySelector('head script:not([src])');

/** Runs the script of index.html, as the browser does before it draws anything. */
function runThemeScript() {
  runInNewContext(themeScript?.textContent ?? '', {
    document,
    get localStorage() {
      return localStorage;
    },
  });
}

/** A new page load: nothing is left on <html>, and index.html runs again. */
async function loadSettings() {
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-theme');
  runThemeScript();
  const velora = await openVelora('/settings');
  const button = (name: string) => {
    const found = velora.app.findAll('main button').find((each) => each.text() === name);
    if (!found) throw new Error(`No button "${name}"`);
    return found;
  };
  const pick = async (name: string) => {
    await button(name).trigger('click');
    await flushPromises();
  };
  const chosen = () =>
    velora.app.findAll('main button[aria-pressed="true"]').map((each) => each.text());
  return { ...velora, pick, chosen };
}

/** What the tokens file goes by: no attribute means following the computer. */
const appliedTheme = () => document.documentElement.getAttribute('data-theme');

/** A browser that blocks site data refuses even to hand out its storage. */
function blockStorage() {
  vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Site data is blocked', 'SecurityError');
  });
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the Theme section of Settings', () => {
  it('has its title, its explanation and the three choices, and no Save button', async () => {
    const { app } = await loadSettings();

    expect(app.get('main h2').text()).toBe('Theme');
    expect(app.get('main p').text()).toBe('System follows your computer’s light or dark setting.');
    expect(app.get('[role="group"][aria-label="Theme"]').findAll('button')).toHaveLength(3);
    expect(app.findAll('main section button').map((each) => each.text())).toEqual([
      'System',
      'Light',
      'Dark',
    ]);
  });

  it('has buttons that do not submit anything', async () => {
    const { app } = await loadSettings();

    const types = app.findAll('main section button').map((each) => each.attributes('type'));

    expect(types).toEqual(['button', 'button', 'button']);
  });
});

describe('System, the choice on first use (AC-8)', () => {
  it('leaves the theme to the computer', async () => {
    const { chosen } = await loadSettings();

    expect(chosen()).toEqual(['System']);
    expect(appliedTheme()).toBeNull();
  });
});

describe('picking a theme (AC-9)', () => {
  it.each([
    ['Light', 'light'],
    ['Dark', 'dark'],
  ])('%s applies at once and is still there after a reload', async (name, theme) => {
    const first = await loadSettings();

    await first.pick(name);
    expect(appliedTheme()).toBe(theme);
    expect(first.chosen()).toEqual([name]);
    first.app.unmount();
    const reloaded = await loadSettings();

    expect(appliedTheme()).toBe(theme);
    expect(reloaded.chosen()).toEqual([name]);
  });

  it('System goes back to following the computer, also after a reload', async () => {
    const first = await loadSettings();
    await first.pick('Dark');

    await first.pick('System');
    expect(appliedTheme()).toBeNull();
    expect(first.chosen()).toEqual(['System']);
    first.app.unmount();
    const reloaded = await loadSettings();

    expect(appliedTheme()).toBeNull();
    expect(reloaded.chosen()).toEqual(['System']);
  });

  it('is still shown after visiting another page', async () => {
    const { pick, chosen, choose } = await loadSettings();
    await pick('Dark');

    await choose('Rides');
    await choose('Settings');

    expect(chosen()).toEqual(['Dark']);
  });
});

describe('a stored value that is not a theme', () => {
  it.each(['', 'blue', 'Dark', 'system', '{"theme":"dark"}'])('"%s" means System', async (bad) => {
    localStorage.setItem('velora-theme', bad);

    const { chosen } = await loadSettings();

    expect(appliedTheme()).toBeNull();
    expect(chosen()).toEqual(['System']);
  });
});

describe('a browser that will not store the choice', () => {
  it('starts with System', async () => {
    blockStorage();

    const { chosen } = await loadSettings();

    expect(chosen()).toEqual(['System']);
    expect(appliedTheme()).toBeNull();
  });

  it('applies the choice while the page is open, without a message', async () => {
    blockStorage();
    const { app, pick, chosen, choose } = await loadSettings();
    const textBefore = app.get('main').text();

    await pick('Dark');
    await choose('Rides');
    await choose('Settings');

    expect(appliedTheme()).toBe('dark');
    expect(chosen()).toEqual(['Dark']);
    expect(app.get('main').text()).toBe(textBefore);
  });

  it('can go back to System', async () => {
    blockStorage();
    const { pick, chosen } = await loadSettings();
    await pick('Light');

    await pick('System');

    expect(appliedTheme()).toBeNull();
    expect(chosen()).toEqual(['System']);
  });

  it('shows System after a reload, not an older choice, when only writing fails', async () => {
    const stored = new Map([['velora-theme', 'light']]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      removeItem: (key: string) => stored.delete(key),
      setItem: () => {
        throw new DOMException('Full', 'QuotaExceededError');
      },
    });
    const first = await loadSettings();

    await first.pick('Dark');
    expect(appliedTheme()).toBe('dark');
    first.app.unmount();
    await loadSettings();

    expect(appliedTheme()).toBeNull();
  });
});

describe('the script in index.html', () => {
  it('runs while the page is read, before the styles and the app', () => {
    const inHead = [...page.head.querySelectorAll('script, style, link[rel="stylesheet"]')];

    expect(inHead[0]).toBe(themeScript);
    expect(themeScript?.getAttributeNames()).toEqual([]);
  });
});
