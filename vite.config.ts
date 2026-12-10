import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  // Served from lombardpress.org/paleographinator2/ (GitHub Pages); `npm run dev` serves it at the same path.
  base: '/paleographinator2/',
  resolve: {
    // lbp-components is linked from ../lbp-components/dist, whose own node_modules has another React:
    // one copy only, the app's.
    dedupe: ['react', 'react-dom'],
    // the library's stylesheet, which its package.json doesn't export yet
    alias: [{ find: /^lbp-components\/style\.css$/,
              replacement: fileURLToPath(new URL('./node_modules/lbp-components/style.css', import.meta.url)) }],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
    css: false,
  },
});
