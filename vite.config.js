import { defineConfig } from 'vite';

// base './' keeps asset URLs relative, so the build works on GitHub Pages, Vercel or any static host.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 } });
