<!-- Above the drop area when an import could not be started or carried on. -->
<template>
  <div class="notice" role="alert">
    <span class="mark">
      <svg class="icon" aria-hidden="true" width="14" height="14" viewBox="0 0 16 16">
        <path d="M8 7v5M8 4v.6" />
      </svg>
    </span>
    <div class="words">
      <strong>The import couldn’t start.</strong>
      <span class="quiet">
        Something went wrong. Your rides are safe on this computer. Try again.
      </span>
    </div>
  </div>
</template>

<style scoped>
.notice {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-4) 20px;
  border: var(--border) solid var(--line);
  border-radius: var(--radius-m);
}

.mark {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--sunk);
  color: var(--ink-2);
}

.words {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

strong {
  font-weight: 600;
}

.quiet {
  font-size: var(--text-small);
}
</style>
