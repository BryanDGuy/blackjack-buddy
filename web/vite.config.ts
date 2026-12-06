import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defaultClientConditions, type UserConfig } from 'vite';
import type { TestUserConfig } from 'vitest/config';

type Config = UserConfig & { test: TestUserConfig };

export default {
  plugins: [svelte()],
  build: {
    outDir: '../api/assets',
    emptyOutDir: true
  },
  resolve: {
    conditions: [...defaultClientConditions] // includes 'browser', which the tests need
  },
  test: {
    environment: 'jsdom',
    globals: true
  }
} satisfies Config;
