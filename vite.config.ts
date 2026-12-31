import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Relative base: the same build works on GitHub Pages, Netlify, any sub-folder, and inside a Capacitor app.
export default defineConfig({
  base: './',
  // The course text gets its own file, so browsers can cache it apart from the app.
  build: { chunkSizeWarningLimit: 1500, rollupOptions: { output: { manualChunks: (id: string) => (id.includes('courses.json') ? 'courses' : undefined) } } },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-180.png'],
      manifest: {
        name: 'TrapLine: chess openings and traps',
        short_name: 'TrapLine',
        description: 'Learn chess openings and their traps by playing them on the board. Free.',
        theme_color: '#191b1b',
        background_color: '#191b1b',
        display: 'standalone',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,json,wasm}'],
        maximumFileSizeToCacheInBytes: 4_000_000,
      },
    }),
  ],
});
