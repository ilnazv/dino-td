import { defineConfig } from 'vite';
export default defineConfig({ publicDir: false, build: { outDir: 'gallery', emptyOutDir: false, lib: { entry: 'src/worlds/viewer.ts', formats: ['es'], fileName: () => 'viewer.js' } } });
