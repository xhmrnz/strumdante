import { defineConfig } from 'vite';

// Relative paths, so the build works from any folder of a site.
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['onnxruntime-web'] },
});
