import { defineConfig } from 'vite';

// Relative URLs, so the build works under https://<user>.github.io/<repository>/.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 } });
