import { onMounted, onUnmounted, readonly, ref, type InjectionKey } from 'vue';
import { getHealth, VELORA_APP } from '../api/health';
import { CHECK_INTERVAL_MS, CHECK_TIMEOUT_MS, CHECKING_SHOWN_MIN_MS } from '../config';
import { isVeloraAnswer } from '../logic/velora-answer';

/** Asks now whether Velora is running. */
export const CHECK_RUNNING: InjectionKey<() => Promise<boolean>> = Symbol('check running');

async function askVelora(): Promise<boolean> {
  const giveUp = new AbortController();
  const timer = setTimeout(() => {
    giveUp.abort();
  }, CHECK_TIMEOUT_MS);
  try {
    return isVeloraAnswer(await getHealth(giveUp.signal), VELORA_APP);
  } catch {
    // Refused, given up or not JSON: each of these is the answer "not running".
    return false;
  } finally {
    clearTimeout(timer);
  }
}

const pause = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

function createRunningCheck() {
  // Velora has just delivered this page, so it starts as running.
  const isRunning = ref(true);
  let latest: Promise<boolean> | undefined;
  let isRetrying = false;

  /** Takes over from any check still under way; `answering` is how its answer arrives. */
  async function check(own = askVelora()): Promise<boolean> {
    latest = own;
    const answer = await own;
    // A newer check is under way: its answer counts, not this late one.
    if (latest !== own) return latest;
    isRunning.value = answer;
    return answer;
  }

  /** "Try again": the checks that run by themselves leave it to finish. */
  async function retry() {
    isRetrying = true;
    const shownLongEnough = Promise.all([askVelora(), pause(CHECKING_SHOWN_MIN_MS)]);
    const answer = await check(shownLongEnough.then(([isUp]) => isUp));
    isRetrying = false;
    return answer;
  }

  function checkByItself() {
    if (!isRetrying) void check();
  }

  return { isRunning: readonly(isRunning), check: () => check(), retry, checkByItself };
}

/**
 * Keeps asking while the app is open (AC-12, AC-13). A browser may slow the interval in a hidden
 * tab, so it also asks as soon as the tab is visible again.
 */
export function useRunningCheck() {
  const { checkByItself, ...running } = createRunningCheck();
  let interval: ReturnType<typeof setInterval> | undefined;

  function checkWhenVisible() {
    if (document.visibilityState === 'visible') checkByItself();
  }

  onMounted(() => {
    interval = setInterval(checkByItself, CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', checkWhenVisible);
  });
  onUnmounted(() => {
    clearInterval(interval);
    document.removeEventListener('visibilitychange', checkWhenVisible);
  });

  return running;
}
