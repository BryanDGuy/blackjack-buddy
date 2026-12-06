import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import sveltePlugin from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';

const globals = {
  console: 'readonly',
  alert: 'readonly',
  window: 'readonly',
  document: 'readonly',
  fetch: 'readonly',
  HTMLElement: 'readonly',
  KeyboardEvent: 'readonly',
  Event: 'readonly'
};

const sharedRules = {
  ...tseslint.configs.recommended.rules,
  '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
  '@typescript-eslint/no-explicit-any': 'error',
  'no-constant-condition': 'error',
  'no-constant-binary-expression': 'error',
  'no-empty': 'error',
  'no-implicit-coercion': 'error',
  'no-unused-expressions': 'error',
  'no-useless-return': 'error',
  'prefer-const': 'error'
};

export default [
  js.configs.recommended,
  {
    files: ['**/*.ts', '**/*.js'],
    languageOptions: {
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        project: './tsconfig.json'
      },
      globals
    },
    plugins: {
      '@typescript-eslint': tseslint
    },
    rules: {
      ...sharedRules,
      '@typescript-eslint/no-unnecessary-condition': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      '@typescript-eslint/prefer-nullish-coalescing': 'error',
      '@typescript-eslint/prefer-optional-chain': 'error'
    }
  },
  {
    files: ['**/*.svelte'],
    languageOptions: {
      parser: svelteParser,
      parserOptions: {
        parser: tsparser,
        ecmaVersion: 2022,
        sourceType: 'module'
      },
      globals
    },
    plugins: {
      svelte: sveltePlugin,
      '@typescript-eslint': tseslint
    },
    rules: {
      ...sveltePlugin.configs.recommended.rules,
      ...sharedRules,
      'svelte/no-at-html-tags': 'error',
      'svelte/valid-compile': 'error'
    }
  },
  {
    ignores: ['node_modules/**', 'dist/**', '*.config.js', '*.config.ts']
  }
];
