import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from '@vben/vite-config';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(async () => {
  return {
    application: {},
    vite: {
      base: "/admin/",
      resolve: {
        alias: {
          '@': path.resolve(currentDir, './src'),
        },
      },
      server: {
        proxy: {
          '/api': {
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/api/, '/api-proxy/api'),
            target: 'https://skillnetic.ai',
            ws: true,
          },
        },
      },
    },
  };
});
