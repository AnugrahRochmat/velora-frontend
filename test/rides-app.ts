import { flushPromises } from '@vue/test-utils';
import type { Ride } from '../src/contract';
import { aRide } from './a-ride';
import { openVelora } from './app';
import { fakeVelora } from './velora';

/** Invented rides, newest first, one a day. Ride 30 is the newest and the shortest. */
export const rides = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    aRide({
      id: count - index,
      startedAt: new Date(Date.UTC(2026, 9, count - index, 8)).toISOString(),
      distanceKm: 20 + index,
    }),
  );

export async function openRides(saved: Ride[] = rides(30), address = '/rides') {
  const velora = fakeVelora();
  velora.rides.push(...saved);
  const opened = await openVelora(address, { velora });
  const { app, router } = opened;

  const rows = () => app.findAll('tbody tr').length;
  const dates = () => app.findAll('tbody a');
  const distances = () => app.findAll('tbody td.distance').map((cell) => cell.text());
  const press = async (text: string, scope = 'main') => {
    const button = app.findAll(`${scope} button`).find((candidate) => candidate.text() === text);
    if (!button) throw new Error(`No button "${text}"`);
    (button.element as HTMLElement).focus();
    await button.trigger('click');
    await flushPromises();
  };
  const filter = (group: 'Distance' | 'Climbing', choice: string) =>
    press(choice, `[role="group"][aria-label="${group}"]`);
  const sortBy = async (name: string) => {
    await app.get(`button[aria-label="Sort by ${name}"]`).trigger('click');
  };
  const moreButton = () =>
    app.findAll('main button').find((part) => part.text().startsWith('Show'));
  const announced = () => app.get('main div.visually-hidden[role="status"]').text();
  const openRide = async (row: number) => {
    const link = dates()[row];
    if (!link) throw new Error(`No row ${String(row)}`);
    await link.trigger('click');
    await flushPromises();
  };
  const back = async () => {
    router.back();
    await flushPromises();
  };
  return {
    ...opened,
    velora,
    rows,
    dates,
    distances,
    press,
    filter,
    sortBy,
    moreButton,
    announced,
    openRide,
    back,
  };
}
