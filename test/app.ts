import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, type RouteRecordRaw } from 'vue-router';
import App from '../src/App.vue';
import { createAppRouter } from '../src/router';
import { fakeVelora } from './velora';

interface Options {
  /** A Velora that the test stops and starts. Without one it simply runs. */
  velora?: Pick<ReturnType<typeof fakeVelora>, 'fetch'>;
  /** A made-up page, for behaviour that no real page shows yet. */
  extraRoute?: RouteRecordRaw;
  /** The address before this one in the history, as it is still there after a reload. */
  earlier?: string;
}

/** Opens Velora at an address, as typing it or reloading does. */
export async function openVelora(address: string, { velora, extraRoute, earlier }: Options = {}) {
  if (!velora) fakeVelora();
  const router = createAppRouter(createMemoryHistory());
  if (extraRoute) router.addRoute(extraRoute);
  if (earlier) await router.push(earlier);
  await router.push(address);
  const app = mount(App, { attachTo: document.body, global: { plugins: [router] } });
  await flushPromises();

  const heading = () => app.get('h1');
  const menuLink = (name: string) => {
    const link = app.findAll('nav a').find((candidate) => candidate.text() === name);
    if (!link) throw new Error(`No menu item "${name}"`);
    return link;
  };
  const choose = async (name: string) => {
    await menuLink(name).trigger('click');
    await flushPromises();
  };
  return { app, router, heading, menuLink, choose };
}
