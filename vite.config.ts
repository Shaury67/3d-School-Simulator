import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 16_384,
  },
  server: {
    host: '0.0.0.0',
  },
});
