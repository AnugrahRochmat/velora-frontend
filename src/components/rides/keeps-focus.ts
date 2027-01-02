import { nextTick, watch, type Ref } from 'vue';

interface ListParts {
  list: Readonly<Ref<HTMLElement | null>>;
  table: Readonly<
    Ref<{
      rowOfDate: (element: Element) => number;
      focusDate: (row: number, options: FocusOptions) => void;
    } | null>
  >;
  filterBar: Readonly<Ref<{ focusDistanceAny: (options: FocusOptions) => void } | null>>;
}

/**
 * AC-12: focus stays through an update of the rides. Rows and controls that remain keep it by
 * themselves; this is for the one that goes away, which is either a ride's date pushed out of the
 * rows shown or "Clear filters". Nothing is scrolled.
 */
export function useKeptFocus(rides: () => unknown, { list, table, filterBar }: ListParts) {
  // Runs when the new rides are known and the old ones are still on screen.
  watch(rides, async () => {
    const focused = document.activeElement;
    if (!focused || !list.value?.contains(focused)) return;
    const row = table.value?.rowOfDate(focused) ?? -1;
    await nextTick();
    if (focused.isConnected) return;
    focusInItsPlace(row);
  });

  function focusInItsPlace(row: number) {
    const options = { preventScroll: true };
    if (row < 0) filterBar.value?.focusDistanceAny(options);
    else table.value?.focusDate(row, options);
  }
}
