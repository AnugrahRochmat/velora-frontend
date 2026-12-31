/** Dragging files over Velora. */
import { onMounted, onUnmounted, ref } from 'vue';

/** The drag's data, when what is dragged is files. */
function fileData(event: DragEvent): DataTransfer | undefined {
  return event.dataTransfer?.types.includes('Files') ? event.dataTransfer : undefined;
}

/** A place that takes dropped files, and whether files are held over it. */
export function useDropTarget(take: (data: DataTransfer) => void) {
  const isOver = ref(false);

  const handlers = {
    dragover(event: DragEvent) {
      const data = fileData(event);
      if (!data) return;
      event.preventDefault();
      data.dropEffect = 'copy';
      isOver.value = true;
    },
    dragleave({ currentTarget, relatedTarget }: DragEvent) {
      // Moving onto something inside the place is not leaving it, so nothing flickers.
      const isInside =
        currentTarget instanceof Node &&
        relatedTarget instanceof Node &&
        currentTarget.contains(relatedTarget);
      if (!isInside) isOver.value = false;
    },
    drop(event: DragEvent) {
      const data = fileData(event);
      if (!data) return;
      event.preventDefault();
      isOver.value = false;
      take(data);
    },
  };

  return { isOver, handlers };
}

/**
 * The whole window takes over file drags, so that the browser never opens or downloads a dropped
 * file. Drop targets see the event first; anywhere else the pointer shows "not allowed".
 */
export function useWindowFileDrag() {
  function refuse(event: DragEvent) {
    const data = fileData(event);
    if (!data || event.defaultPrevented) return;
    event.preventDefault();
    data.dropEffect = 'none';
  }

  onMounted(() => {
    window.addEventListener('dragover', refuse);
    window.addEventListener('drop', refuse);
  });
  onUnmounted(() => {
    window.removeEventListener('dragover', refuse);
    window.removeEventListener('drop', refuse);
  });
}
