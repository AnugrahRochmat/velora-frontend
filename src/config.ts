/** How often every page asks whether Velora is running (AC-12, AC-13). */
export const CHECK_INTERVAL_MS = 4000;
/** No answer within this counts as not running. */
export const CHECK_TIMEOUT_MS = 3000;
/** "Checking…" stays at least this long, so that a press is seen to do something. */
export const CHECKING_SHOWN_MIN_MS = 500;
/** A page load with no answer by now counts as failed (AC-14). */
export const LOAD_TIMEOUT_MS = 30_000;
/** The menu is above the page, not beside it. The same width as in the style sheets. */
export const NARROW_WINDOW_QUERY = '(max-width: 771px)';
