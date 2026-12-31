import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import vue from 'eslint-plugin-vue';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

/**
 * The layers of the clean-code rules: what these files must not import.
 * @param {string[]} files
 * @param {string[]} patterns
 * @param {string} reason
 */
function forbidImports(files, patterns, reason) {
  return {
    files,
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: patterns, message: reason }] }],
    },
  };
}

export default defineConfig(
  { ignores: ['dist/', 'coverage/', 'src/api/schema.d.ts'] },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  vue.configs['flat/recommended'],
  {
    languageOptions: {
      parserOptions: {
        // Covers every file. The project service does not find .vue files through references.
        project: './tsconfig.node.json',
        tsconfigRootDir: import.meta.dirname,
        extraFileExtensions: ['.vue'],
      },
    },
    rules: {
      complexity: ['error', 8],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'max-lines': ['error', { max: 250, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 40, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
    // TypeScript checks for undefined names itself.
    rules: { 'no-undef': 'off' },
  },
  {
    // A describe block is a list of examples, not one long function.
    files: ['test/**/*.ts'],
    rules: { 'max-lines-per-function': 'off' },
  },
  forbidImports(
    ['src/components/**', 'src/pages/**'],
    ['**/api/**'],
    'Screens and components reach the backend only through state.',
  ),
  forbidImports(
    ['src/state/**'],
    ['**/components/**', '**/pages/**'],
    'State holds and loads data; it does not build layout.',
  ),
  forbidImports(
    ['src/logic/**'],
    ['vue', 'vue-router', '**/api/**', '**/state/**', '**/components/**', '**/pages/**'],
    'Logic is plain functions: no Vue and no outside world.',
  ),
  forbidImports(
    ['src/api/**'],
    ['**/components/**', '**/pages/**', '**/state/**'],
    'API access only talks to the backend.',
  ),
  // Last, so that formatting is left to Prettier.
  prettier,
);
