import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      onwarn(warning, warn) {
        // zod v4 ships explanatory comments containing @__PURE__ annotations that
        // Rollup cannot interpret in place and removes. Harmless third-party noise.
        if (warning.code === 'INVALID_ANNOTATION' && warning.id?.includes('node_modules/zod')) {
          return;
        }
        warn(warning);
      },
    },
  },
});
