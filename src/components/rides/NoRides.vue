<!-- AC-13: the page's own Import rides button is the only one. -->
<template>
  <div class="empty">
    <h2>No rides yet.</h2>
    <p class="quiet">
      Press <strong>Import rides</strong> to add the .fit files from your bike computer. Every ride
      will be listed here.
    </p>
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: 48px 0;
}

h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-h2);
  font-weight: 600;
  line-height: 1.2;
}

strong {
  color: var(--ink);
}
</style>
