/** A page of Velora. The menu, the addresses and the tab titles all come from this list. */
export interface Page {
  name: string;
  path: string;
}

export interface MenuGroup {
  heading?: string;
  pages: Page[];
}

export const MENU_GROUPS: MenuGroup[] = [
  { pages: [{ name: 'Home', path: '/home' }] },
  {
    heading: 'Studio',
    pages: [
      { name: 'Rides', path: '/rides' },
      { name: 'Records', path: '/records' },
    ],
  },
  {
    heading: 'Insights',
    pages: [
      { name: 'Fitness', path: '/fitness' },
      { name: 'Trends', path: '/trends' },
      { name: 'Zones', path: '/zones' },
    ],
  },
  { pages: [{ name: 'Settings', path: '/settings' }] },
];

export const PAGES: Page[] = MENU_GROUPS.flatMap((group) => group.pages);

/** Where Velora opens: Rides until Home is built. */
export const START_PATH = '/rides';
