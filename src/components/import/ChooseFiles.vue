<!-- A button that opens the file picker; what is chosen is imported at once (AC-2). -->
<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { pickedFromList } from '../../state/dropped-files';
import { useImportPanel } from './use-import-panel';

// The class and attributes given from outside belong to the button, not to the hidden input.
defineOptions({ inheritAttrs: false });

const panel = useImportPanel();
const input = useTemplateRef<HTMLInputElement>('input');

function choose() {
  const chosen = input.value;
  if (!chosen?.files?.length) return;
  const picked = pickedFromList(chosen.files);
  // Emptied, so that choosing the same files again counts as a choice.
  chosen.value = '';
  void panel.begin(picked);
}
</script>

<template>
  <button type="button" v-bind="$attrs" @click="input?.click()"><slot /></button>
  <input ref="input" type="file" accept=".fit" multiple hidden @change="choose" />
</template>
