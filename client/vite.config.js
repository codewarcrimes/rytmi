import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const base = process.env.VITE_BASE_PATH || '/rytmi/';

export default defineConfig({
  plugins: [react()],
  base,
  server: {
    proxy: {
      [`${base}api`]: 'http://localhost:3000',
    },
  },
});
