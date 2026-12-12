import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // No GitHub Pages o site fica em /<nome-do-repositorio>/.
  // O workflow de deploy define BASE_PATH; localmente o site fica na raiz "/".
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // Permite abrir o jogo de outros PCs da mesma rede (http://<ip-do-pc>:5173).
    host: true,
  },
});
