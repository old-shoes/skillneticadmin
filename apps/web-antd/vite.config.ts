import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from '@vben/vite-config';
import { loadEnv } from 'vite';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(async ({ mode }) => {
  const env = loadEnv(mode, currentDir, '');

  return {
    application: {},
    vite: {
      base: env.VITE_BASE || '/admin/',
      resolve: {
        alias: {
          '@': path.resolve(currentDir, './src'),
        },
      },
      server: {
        proxy: {
          '/api': {
            changeOrigin: true,
            target: env.VITE_PROXY_TARGET || 'https://skillnetic.ai',
            ws: true,
          },
        },
      },
    },
  };
});
