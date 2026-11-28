import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const raiz = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        inicio: resolve(raiz, 'index.html'),
        entrar: resolve(raiz, 'paginas/entrar.html'),
        aluno: resolve(raiz, 'paginas/aluno.html'),
        professor: resolve(raiz, 'paginas/professor.html'),
        secretaria: resolve(raiz, 'paginas/secretaria.html'),
      },
    },
  },
});
