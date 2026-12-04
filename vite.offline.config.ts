import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    outDir: 'dist-offline',
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 1000000,
    rollupOptions: {
      input: path.resolve(__dirname, 'src/offline/offlineEntry.tsx'),
      output: {
        format: 'iife',
        name: 'ClassArenaOffline',
        inlineDynamicImports: true,
        entryFileNames: 'assets/offline.js',
        assetFileNames: 'assets/offline.[ext]',
      },
    },
  },
});
