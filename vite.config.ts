import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import headers from './deploy/headers.json' with { type: 'json' };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // the workers import platenest, which is split into chunks: only ES modules can do that
  worker: { format: 'es' },
  // the built site is checked with the headers it is to be served with
  preview: { headers },
  test: { include: ['tests/**/*.test.{ts,tsx}'], setupFiles: ['tests/setup.ts'] },
});
