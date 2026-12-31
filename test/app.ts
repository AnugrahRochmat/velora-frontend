import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory } from 'vue-router';
import App from '../src/App.vue';
import { createAppRouter } from '../src/router';

/** Opens Velora at an address, as typing it or reloading does. */
export async function openVelora(address: string) {
  const router = createAppRouter(createMemoryHistory());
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
