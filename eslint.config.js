import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/._*', 'dist/', 'node_modules/', 'coverage/', 'playwright-report/', 'test-results/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.browser, ...globals.node },
    },
  },
  // The benchmark CLI (bench/) runs under Node.
  {
    files: ['bench/**/*.{ts,mjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },
  // Principle II / research R2: the core is deterministic. No Math.random anywhere in src/lib.
  {
    files: ['src/lib/**/*.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'src/lib must be deterministic; use mulberry32 from random.ts.' },
      ],
    },
  },
  // The top-level core never imports UI or network code (polish -> core only, never the reverse).
  {
    files: ['src/lib/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'src/lib is framework-free.' },
            { name: 'react-dom', message: 'src/lib is framework-free.' },
            { name: '@anthropic-ai/sdk', message: 'Only src/lib/polish may use the network.' },
          ],
          patterns: [{ group: ['./polish', './polish/*'], message: 'Core must not depend on polish.' }],
        },
      ],
    },
  },
);
