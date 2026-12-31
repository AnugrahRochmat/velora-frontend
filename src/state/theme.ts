import { readonly, ref } from 'vue';

export type ThemeChoice = 'system' | 'light' | 'dark';

/** The script in index.html reads the same key. */
const STORAGE_KEY = 'velora-theme';

/**
 * The theme in effect is what stands on <html>: put there by index.html when the page loads,
 * then by a choice here. It therefore also holds when the browser stores nothing.
 */
function appliedTheme(): ThemeChoice {
  const { theme } = document.documentElement.dataset;
  return theme === 'light' || theme === 'dark' ? theme : 'system';
}

/** No attribute means the tokens follow the computer (AC-8). */
function apply(choice: ThemeChoice) {
  if (choice === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = choice;
}

function store(choice: ThemeChoice) {
  try {
    // Removed first, so that a failed write never brings an older choice back after a reload.
    localStorage.removeItem(STORAGE_KEY);
    if (choice !== 'system') localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // The browser will not store it. The Requirement asks for no message: the choice stays
    // while the page is open, and the next load is System.
  }
}

export function useThemeChoice() {
  const choice = ref(appliedTheme());

  function choose(next: ThemeChoice) {
    apply(next);
    store(next);
    choice.value = next;
  }

  return { choice: readonly(choice), choose };
}
