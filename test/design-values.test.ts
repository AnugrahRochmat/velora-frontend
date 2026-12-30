import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = join(import.meta.dirname, '..', 'src');

/** Every component and style sheet except the tokens, which are where the values live. */
const files = readdirSync(source, { recursive: true, encoding: 'utf8' })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => /\.(vue|css)$/.test(file) && file !== 'styles/tokens.css');

const TYPED_COLOUR =
  /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|oklch|oklab)\(|(color|background|fill|stroke)\s*[:=]\s*"?(white|black|red|green|blue|yellow|grey|gray|orange)\b/i;
const TYPED_FONT = /font-family\s*:(?!\s*var\(--font-)/i;

describe('design tokens', () => {
  it('finds the files to check', () => {
    expect(files).toContain('styles/base.css');
    expect(files).toContain('components/SideMenu.vue');
  });

  it.each(files)('%s has no colour or font typed in by hand', (file) => {
    const text = readFileSync(join(source, file), 'utf8');

    expect(text).not.toMatch(TYPED_COLOUR);
    expect(text).not.toMatch(TYPED_FONT);
  });
});
