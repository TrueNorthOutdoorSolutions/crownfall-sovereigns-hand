import { cpSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Only the current entry page and presentation assets ship. Keep the archived
// page, menu backgrounds and baked-in buttons intact in the source checkout.
const assets = resolve(__dirname, 'public');
const retired = new Set([
  'v02/menu', 'v02/menu-bg.webp', 'v02/home-title-v4.webp',
  'v02/home-ai-panel.webp', 'v02/home-arena-panel.webp', 'v02/home-campaign-panel.webp',
]);

export default defineConfig({
  server: { proxy: {
    "/vesper/": "http://127.0.0.1:3242",
    "/crownfall-models/": { target: "http://127.0.0.1:3241", rewrite: path => path.replace(/^\/crownfall-models\//, "/") },
  } },
  build: { copyPublicDir: false },
  plugins: [react(), {
    name: 'current-game-assets',
    apply: 'build',
    writeBundle({ dir }) {
      if (!dir) throw new Error('Expected a game output directory');
      cpSync(assets, dir, {
        recursive: true,
        filter: path => !retired.has(relative(assets, path).split(sep).join('/')),
      });
    },
  }],
});
