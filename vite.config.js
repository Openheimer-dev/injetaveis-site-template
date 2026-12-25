import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    target: 'es2022',
    // Three.js é carregado por import() dinâmico só no hero (chunk separado)
    chunkSizeWarningLimit: 900,
  },
});
