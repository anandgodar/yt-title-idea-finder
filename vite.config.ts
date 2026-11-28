/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    // exFAT/macOS AppleDouble metadata files
    exclude: ['**/._*', '**/node_modules/**'],
  },
});
