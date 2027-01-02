import { onMounted, onUnmounted, readonly, ref, type Ref } from 'vue';

/** Whether the content of a box is wider than the box, as the window is now. */
export function useScrollsSideways(box: Readonly<Ref<HTMLElement | null>>) {
  const isScrolling = ref(false);
  let observer: ResizeObserver | undefined;

  onMounted(() => {
    const element = box.value;
    if (!element) return;
    // Also reports once when it starts, and when the content changes its width.
    observer = new ResizeObserver(() => {
      isScrolling.value = element.scrollWidth > element.clientWidth;
    });
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
  });
  onUnmounted(() => observer?.disconnect());

  return readonly(isScrolling);
}
