<script setup lang="ts">
import { pickedFromDrop } from '../../state/dropped-files';
import ChooseFiles from './ChooseFiles.vue';
import { useDropTarget } from './file-drag';
import { useImportPanel } from './use-import-panel';

const panel = useImportPanel();
const { isOver, handlers } = useDropTarget((data) => void panel.begin(pickedFromDrop(data)));
</script>

<template>
  <div class="drop">
    <div class="box" :class="{ over: isOver }" data-drop-area v-on="handlers">
      <svg class="icon" aria-hidden="true" width="40" height="40" viewBox="0 0 16 16">
        <path d="M8 11V3M4.5 6.5 8 3l3.5 3.5M3 13h10" />
      </svg>
      <strong>Drop your .fit files here</strong>
      <p class="quiet">One or many. They’re in the activities folder on your iGPSport.</p>
      <ChooseFiles class="button-primary" data-choose-files>Choose files</ChooseFiles>
    </div>
    <p class="note quiet">
      Rides already in Velora are skipped, so you can drop the whole folder every time. Files stay
      on this computer.
    </p>
  </div>
</template>

<style scoped>
.drop {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 44px var(--space-5);
  border: 2px dashed var(--field);
  border-radius: var(--radius-l);
  background: var(--bg);
  text-align: center;
}

/* Shape and colour both change, so colour is not the only sign. */
.box.over {
  border-style: solid;
  border-color: var(--accent);
  background: var(--accent-soft);
}

.icon {
  color: var(--accent);
}

strong {
  font-family: var(--font-display);
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.2;
}

.box p {
  max-width: 34ch;
}

.note {
  max-width: 62ch;
  font-size: var(--text-small);
}
</style>
