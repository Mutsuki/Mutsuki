import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const rootDir = import.meta.dirname;

export default defineConfig({
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
  build: {
    outDir: path.resolve(rootDir, '../assets/contrib-graph'),
    emptyOutDir: true,
    sourcemap: false,
    codeSplitting: false,
    lib: {
      entry: path.resolve(rootDir, 'src/main.tsx'),
      formats: ['es'],
      fileName: () => 'bundle.js',
    },
    rollupOptions: {
      output: {
        assetFileNames: (assetInfo) =>
          assetInfo.names?.some((n) => n.endsWith('.css')) ? 'contrib.css' : 'assets/[name][extname]',
      },
    },
  },
});