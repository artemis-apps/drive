import { ismouFavicon } from '@ismou-workspace/ui/vite';
import { phosphorIcons } from '@ismou-workspace/ui/vite/phosphor-icons';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** The drive API in development; in production it serves this client itself. */
const DRIVE_API_URL = 'http://localhost:4200';

export default defineConfig({
  // Relative asset addresses: the server names the app's base path in `<base>`.
  base: './',
  plugins: [react(), tailwindcss(), ismouFavicon('drive'), phosphorIcons()],
  server: {
    port: 5175,
    strictPort: true,
    proxy: {
      '/api': DRIVE_API_URL,
      '/.well-known': DRIVE_API_URL,
    },
  },
});
